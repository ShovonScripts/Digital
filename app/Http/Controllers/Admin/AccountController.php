<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Middleware\EnforceSessionValidity;
use App\Models\AuditLog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class AccountController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('Admin/Account', [
            'account' => [
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'last_login_at' => optional($user->last_login_at)->toDateTimeString(),
            ],
        ])->withViewData([
            'seo' => ['title' => 'Account & Security | NDC Admin'],
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:180', Rule::unique('users', 'email')->ignore($user->id)],
        ]);

        $oldEmail = $user->email;
        $validated['name'] = trim($validated['name']);
        $validated['email'] = Str::lower(trim($validated['email']));

        $user->update($validated);
        AuditLog::record('account.profile_updated', $user, [
            'email_from' => $oldEmail,
            'email_to' => $user->email,
        ]);

        return back()->with('success', 'Profile details updated.');
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', Password::min(10)->mixedCase()->numbers()],
        ]);

        $currentSessionId = $request->session()->getId();

        DB::transaction(function () use ($user, $validated, $currentSessionId): void {
            $user->forceFill([
                'password' => Hash::make($validated['password']),
                'remember_token' => Str::random(60),
            ])->save();

            // Revoke any outstanding password reset links for this account
            DB::table(config('auth.passwords.users.table', 'password_reset_tokens'))
                ->whereRaw('LOWER(email) = ?', [Str::lower($user->email)])
                ->delete();

            // Invalidate other sessions when using database session driver
            if (config('session.driver') === 'database') {
                try {
                    DB::table(config('session.table', 'sessions'))
                        ->where('user_id', $user->id)
                        ->where('id', '!=', $currentSessionId)
                        ->delete();
                } catch (\Throwable) {
                    // Non-fatal if session table absent in array-driver tests
                }
            }
        });

        try {
            Auth::logoutOtherDevices($validated['password']);
        } catch (\Throwable) {
            // Safely continue if driver does not require rehash logout
        }

        EnforceSessionValidity::syncCurrentSession($request, $user->fresh());
        $request->session()->regenerate();
        AuditLog::record('account.password_changed', $user);

        return back()->with('success', 'Password updated and other sessions invalidated.');
    }
}
