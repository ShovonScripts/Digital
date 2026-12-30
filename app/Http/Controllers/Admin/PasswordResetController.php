<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password as PasswordBroker;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PasswordResetController extends Controller
{
    private const GENERIC_RESET_SENT_MESSAGE = 'If an active administrator account matches that email address, a password reset link has been sent.';

    public function showLinkRequestForm(): Response
    {
        return Inertia::render('Admin/ForgotPassword')->withViewData([
            'seo' => [
                'title' => 'Password Recovery | NDC Admin',
                'description' => 'Request a secure password reset link for Nasir Digital Consultancy Command Desk.',
                'type' => 'website',
            ],
        ]);
    }

    public function sendResetLinkEmail(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:180'],
        ]);

        $email = Str::lower(trim($validated['email']));
        $throttleKey = 'pw-reset-req:'.$email.'|'.$request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 3)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            throw ValidationException::withMessages([
                'email' => "Too many password recovery requests. Please wait {$seconds} seconds and try again.",
            ]);
        }

        RateLimiter::hit($throttleKey, 60);

        // Only dispatch reset links for existing ACTIVE accounts, without revealing account status.
        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();

        if ($user && $user->is_active) {
            try {
                PasswordBroker::broker()->sendResetLink(['email' => $user->email]);
                AuditLog::record('auth.password_reset_requested', $user, ['email' => $user->email], $request->ip());
            } catch (\Throwable $e) {
                // Never log raw reset tokens or reset URLs.
                Log::warning('mail.queue_failed', [
                    'notification' => 'admin_password_reset',
                    'user_id' => $user->id,
                    'exception' => $e::class,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return back()->with('success', self::GENERIC_RESET_SENT_MESSAGE);
    }

    public function showResetForm(Request $request, string $token): Response
    {
        return Inertia::render('Admin/ResetPassword', [
            'token' => $token,
            'email' => $this->queryStringParam($request, 'email'),
        ])->withViewData([
            'seo' => [
                'title' => 'Set New Password | NDC Admin',
                'description' => 'Complete secure password recovery for NDC Command Desk.',
                'type' => 'website',
            ],
        ]);
    }

    public function reset(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email', 'max:180'],
            'password' => ['required', 'confirmed', Password::min(10)->mixedCase()->numbers()],
        ]);

        $email = Str::lower(trim($validated['email']));
        $throttleKey = 'pw-reset-exec:'.$email.'|'.$request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            throw ValidationException::withMessages([
                'email' => "Too many password reset attempts. Please wait {$seconds} seconds and try again.",
            ]);
        }

        // Reject inactive accounts with the same generic invalid-token response (no enumeration).
        $targetUser = User::whereRaw('LOWER(email) = ?', [$email])->first();
        if (! $targetUser || ! $targetUser->is_active) {
            RateLimiter::hit($throttleKey, 60);
            throw ValidationException::withMessages([
                'email' => 'This password reset link is invalid or has expired. Please request a new one.',
            ]);
        }

        $status = PasswordBroker::broker()->reset(
            [
                'email' => $targetUser->email,
                'password' => $validated['password'],
                'password_confirmation' => $request->input('password_confirmation'),
                'token' => $validated['token'],
            ],
            function (User $user, string $password) use ($request): void {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                if (config('session.driver') === 'database') {
                    try {
                        DB::table(config('session.table', 'sessions'))
                            ->where('user_id', $user->id)
                            ->delete();
                    } catch (\Throwable) {
                        // Safe fallback when session table is not active
                    }
                }

                event(new PasswordReset($user));
                AuditLog::record('auth.password_reset_completed', $user, ['email' => $user->email], $request->ip());
            }
        );

        if ($status !== PasswordBroker::PASSWORD_RESET) {
            RateLimiter::hit($throttleKey, 60);
            throw ValidationException::withMessages([
                'email' => 'This password reset link is invalid or has expired. Please request a new one.',
            ]);
        }

        RateLimiter::clear($throttleKey);

        return redirect()
            ->route('admin.login')
            ->with('success', 'Your password has been reset securely. Sign in below with your new password.');
    }
}
