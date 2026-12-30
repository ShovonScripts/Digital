<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Services\TelegramNotifier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AuthController extends Controller
{
    public function showLogin(): Response|RedirectResponse
    {
        if (Auth::check()) {
            return redirect()->route('admin.dashboard');
        }

        return Inertia::render('Admin/Login')->withViewData([
            'seo' => [
                'title' => 'Executive Admin Sign In | NDC',
                'description' => 'Authorized administrator access for Nasir Digital Consultancy Limited.',
                'type' => 'website',
            ],
        ]);
    }

    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['nullable', 'boolean'],
        ]);

        $normalizedEmail = Str::lower(trim($credentials['email']));
        $throttleKey = $normalizedEmail.'|'.$request->ip();
        $emailHash = substr(hash('sha256', $normalizedEmail), 0, 16);

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            Log::warning('auth.login_throttled', [
                'email_hash' => $emailHash,
                'ip' => $request->ip(),
                'retry_after' => $seconds,
            ]);
            throw ValidationException::withMessages([
                'email' => "Too many login attempts. Please wait {$seconds} seconds and try again.",
            ]);
        }

        if (! Auth::attempt(['email' => $normalizedEmail, 'password' => $credentials['password']], (bool) ($credentials['remember'] ?? false))) {
            RateLimiter::hit($throttleKey, 60);
            Log::warning('auth.login_failed', [
                'email_hash' => $emailHash,
                'ip' => $request->ip(),
            ]);
            throw ValidationException::withMessages([
                'email' => 'The provided credentials do not match our records.',
            ]);
        }

        $user = Auth::user();
        if (! $user || ! $user->is_active) {
            RateLimiter::hit($throttleKey, 60);
            Log::warning('auth.login_inactive_blocked', [
                'email_hash' => $emailHash,
                'ip' => $request->ip(),
            ]);
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            throw ValidationException::withMessages([
                'email' => 'The provided credentials do not match our records.',
            ]);
        }

        RateLimiter::clear($throttleKey);
        $request->session()->regenerate();
        $user->forceFill(['last_login_at' => now()])->save();

        AuditLog::record('auth.login', $user, ['email' => $user->email], $request->ip());
        app(TelegramNotifier::class)->notifyAdminLogin($user, $request->ip(), (string) $request->userAgent());

        return redirect()->intended(route('admin.dashboard'));
    }

    public function logout(Request $request): RedirectResponse
    {
        $user = Auth::user();
        if ($user) {
            AuditLog::record('auth.logout', $user, [], $request->ip());
        }

        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('admin.login');
    }
}
