<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Middleware\EnforceSessionValidity;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password as PasswordBroker;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', User::class);

        $search = mb_substr(trim($this->queryStringParam($request, 'search')), 0, 120);
        $role = $this->queryStringParam($request, 'role', 'all');
        $status = $this->queryStringParam($request, 'status', 'all');

        $query = User::query()
            ->where('role', '!=', User::ROLE_CLIENT)
            ->select(['id', 'name', 'email', 'role', 'is_active', 'last_login_at', 'created_at'])
            ->latest('id');

        if ($role !== 'all' && array_key_exists($role, User::ROLES)) {
            $query->where('role', $role);
        }

        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        }

        if ($search !== '') {
            $escaped = $this->escapeLike($search);
            $query->where(function ($q) use ($escaped) {
                $q->whereRaw("name LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("email LIKE ? ESCAPE '!'", ["%{$escaped}%"]);
            });
        }

        $statsRow = User::query()
            ->where('role', '!=', User::ROLE_CLIENT)
            ->selectRaw('COUNT(*) as total, SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_count, SUM(CASE WHEN role = ? AND is_active = 1 THEN 1 ELSE 0 END) as active_super_admins, SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive_count', [User::ROLE_SUPER_ADMIN])
            ->first();

        return Inertia::render('Admin/Users', [
            'users' => $query->paginate(15)->withQueryString(),
            'roles' => User::ROLES,
            'stats' => [
                'total' => (int) ($statsRow->total ?? 0),
                'active' => (int) ($statsRow->active_count ?? 0),
                'active_super_admins' => (int) ($statsRow->active_super_admins ?? 0),
                'inactive' => (int) ($statsRow->inactive_count ?? 0),
            ],
            'filters' => [
                'search' => $search,
                'role' => $role,
                'status' => $status,
            ],
        ])->withViewData([
            'seo' => ['title' => 'Team Management | NDC Admin'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', User::class);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:180', 'unique:users,email'],
            'role' => ['required', Rule::in(array_keys(User::ROLES))],
            'is_active' => ['required', 'boolean'],
            'password' => ['required', 'confirmed', Password::min(10)->mixedCase()->numbers()],
        ]);

        $created = DB::transaction(function () use ($validated, $request): User {
            $user = new User;
            $user->forceFill([
                'name' => trim($validated['name']),
                'email' => Str::lower(trim($validated['email'])),
                'password' => Hash::make($validated['password']),
                'role' => $validated['role'],
                'is_active' => (bool) $validated['is_active'],
                'email_verified_at' => now(),
            ])->save();

            AuditLog::record('team.user_created', $user, [
                'email' => $user->email,
                'role' => $user->role,
                'is_active' => $user->is_active,
            ], $request->ip());

            return $user;
        });

        return back()->with('success', "Team member \"{$created->name}\" created with role ".(User::ROLES[$created->role] ?? $created->role).'.');
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        Gate::authorize('update', $user);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:180', Rule::unique('users', 'email')->ignore($user->id)],
            'role' => ['required', Rule::in(array_keys(User::ROLES))],
            'is_active' => ['required', 'boolean'],
        ]);

        $actor = $request->user();
        $newRole = $validated['role'];
        $newActive = (bool) $validated['is_active'];

        // Prevent self-deactivation
        if ($actor->id === $user->id && ! $newActive) {
            throw ValidationException::withMessages([
                'is_active' => 'You cannot deactivate your own administrator account.',
            ]);
        }

        DB::transaction(function () use ($user, $validated, $newRole, $newActive, $request): void {
            $fresh = User::whereKey($user->id)->lockForUpdate()->firstOrFail();

            $wasActiveSuperAdmin = $fresh->role === User::ROLE_SUPER_ADMIN && $fresh->is_active;
            $remainsActiveSuperAdmin = $newRole === User::ROLE_SUPER_ADMIN && $newActive;

            if ($wasActiveSuperAdmin && ! $remainsActiveSuperAdmin) {
                $activeSuperAdmins = User::where('role', User::ROLE_SUPER_ADMIN)
                    ->where('is_active', true)
                    ->count();

                if ($activeSuperAdmins <= 1) {
                    throw ValidationException::withMessages([
                        'role' => 'Cannot demote or deactivate the last active Super Admin account.',
                    ]);
                }
            }

            $oldRole = $fresh->role;
            $oldActive = $fresh->is_active;
            $oldEmail = $fresh->email;
            $newEmail = Str::lower(trim($validated['email']));

            $fresh->forceFill([
                'name' => trim($validated['name']),
                'email' => $newEmail,
                'role' => $newRole,
                'is_active' => $newActive,
                ...((! $newActive || $oldRole !== $newRole) ? ['remember_token' => Str::random(60)] : []),
            ])->save();

            if (! $newActive || Str::lower($oldEmail) !== $newEmail) {
                $this->revokePasswordResetTokens($oldEmail);
                $this->revokePasswordResetTokens($newEmail);
            }

            if (! $newActive) {
                $this->invalidateUserSessions($fresh->id);
            }

            AuditLog::record('team.user_updated', $fresh, [
                'email' => $fresh->email,
                'role_from' => $oldRole,
                'role_to' => $newRole,
                'is_active_from' => $oldActive,
                'is_active_to' => $newActive,
            ], $request->ip());
        });

        return back()->with('success', "Account for \"{$user->fresh()->name}\" updated.");
    }

    public function toggleStatus(Request $request, User $user): RedirectResponse|JsonResponse
    {
        $actor = $request->user();

        if ($actor->id === $user->id && $user->is_active) {
            throw ValidationException::withMessages([
                'status' => 'You cannot deactivate your own administrator account.',
            ]);
        }

        Gate::authorize('toggleStatus', $user);

        $newStatus = ! $user->is_active;

        DB::transaction(function () use ($user, $newStatus, $request): void {
            $fresh = User::whereKey($user->id)->lockForUpdate()->firstOrFail();

            if (! $newStatus && $fresh->role === User::ROLE_SUPER_ADMIN && $fresh->is_active) {
                $activeSuperAdmins = User::where('role', User::ROLE_SUPER_ADMIN)
                    ->where('is_active', true)
                    ->count();

                if ($activeSuperAdmins <= 1) {
                    throw ValidationException::withMessages([
                        'status' => 'Cannot deactivate the last active Super Admin account.',
                    ]);
                }
            }

            $fresh->forceFill([
                'is_active' => $newStatus,
                ...(! $newStatus ? ['remember_token' => Str::random(60)] : []),
            ])->save();

            if (! $newStatus) {
                $this->invalidateUserSessions($fresh->id);
            }

            AuditLog::record(
                $newStatus ? 'team.user_activated' : 'team.user_deactivated',
                $fresh,
                ['email' => $fresh->email],
                $request->ip()
            );
        });

        $label = $newStatus ? 'activated' : 'deactivated';
        $message = "Account \"{$user->email}\" has been {$label}.";

        if ($request->expectsJson()) {
            return response()->json([
                'message' => $message,
                'user' => [
                    'id' => $user->id,
                    'is_active' => $newStatus,
                ],
            ]);
        }

        return back()->with('success', $message);
    }

    public function resetPassword(Request $request, User $user): RedirectResponse
    {
        Gate::authorize('resetPassword', $user);

        $validated = $request->validate([
            'password' => ['required', 'confirmed', Password::min(10)->mixedCase()->numbers()],
        ]);

        DB::transaction(function () use ($user, $validated, $request): void {
            $user->forceFill([
                'password' => Hash::make($validated['password']),
                'remember_token' => Str::random(60),
            ])->save();

            $this->revokePasswordResetTokens($user->email);
            $this->invalidateUserSessions($user->id, $request->user()->id === $user->id ? $request->session()->getId() : null);

            // Never log raw passwords
            AuditLog::record('team.password_reset', $user, [
                'email' => $user->email,
            ], $request->ip());
        });

        if ($request->user()->id === $user->id) {
            EnforceSessionValidity::syncCurrentSession($request, $user->fresh());
            $request->session()->regenerate();
        }

        return back()->with('success', "Password updated for {$user->email} and active sessions invalidated.");
    }

    public function sendResetLink(Request $request, User $user): RedirectResponse
    {
        Gate::authorize('resetPassword', $user);

        if (! $user->is_active) {
            throw ValidationException::withMessages([
                'email' => 'Activate this account before dispatching a password recovery email.',
            ]);
        }

        try {
            PasswordBroker::broker()->sendResetLink(['email' => $user->email]);
            AuditLog::record('team.reset_link_sent', $user, [
                'email' => $user->email,
            ], $request->ip());
        } catch (\Throwable $e) {
            Log::warning('mail.queue_failed', [
                'notification' => 'admin_triggered_password_reset',
                'user_id' => $user->id,
                'exception' => $e::class,
                'error' => $e->getMessage(),
            ]);

            return back()->with('error', 'Unable to dispatch recovery email. Please check SMTP configuration.');
        }

        return back()->with('success', "Password recovery email queued for delivery to {$user->email}.");
    }

    private function revokePasswordResetTokens(string $email): void
    {
        try {
            DB::table(config('auth.passwords.users.table', 'password_reset_tokens'))
                ->whereRaw('LOWER(email) = ?', [Str::lower(trim($email))])
                ->delete();
        } catch (\Throwable) {
            // Safe fallback if table is absent
        }
    }

    private function invalidateUserSessions(int $userId, ?string $exceptSessionId = null): void
    {
        if (config('session.driver') !== 'database') {
            return;
        }

        try {
            DB::table(config('session.table', 'sessions'))
                ->where('user_id', $userId)
                ->when($exceptSessionId, fn ($q) => $q->where('id', '!=', $exceptSessionId))
                ->delete();
        } catch (\Throwable) {
            // Safe fallback if session table is absent
        }
    }
}
