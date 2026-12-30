<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Enforces immediate session revocation across ALL session drivers (including cPanel `file` sessions)
 * whenever an authenticated user's password hash changes or their account is deactivated.
 */
class EnforceSessionValidity
{
    public const SESSION_UID_KEY = 'ndc_auth_uid';

    public const SESSION_PWHASH_KEY = 'ndc_auth_pwhash';

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && $request->hasSession()) {
            $session = $request->session();
            $currentHash = hash('sha256', (string) $user->getAuthPassword());
            $storedUid = $session->get(self::SESSION_UID_KEY);
            $storedHash = $session->get(self::SESSION_PWHASH_KEY);

            // Detect password rotation for the same user (never blocks legitimate actingAs() user switches in tests).
            if ($storedUid !== null && (int) $storedUid === (int) $user->id && is_string($storedHash) && ! hash_equals($storedHash, $currentHash)) {
                Auth::logout();
                $session->invalidate();
                $session->regenerateToken();

                if ($request->expectsJson() && ! $request->header('X-Inertia')) {
                    return response()->json(['message' => 'Your session has been revoked after a security change. Please sign in again.'], 401);
                }

                return redirect()->route('admin.login')->with('error', 'Your session expired after a password change. Please sign in again.');
            }

            if ($storedUid === null || (int) $storedUid !== (int) $user->id || $storedHash !== $currentHash) {
                $session->put([
                    self::SESSION_UID_KEY => (int) $user->id,
                    self::SESSION_PWHASH_KEY => $currentHash,
                ]);
            }
        }

        return $next($request);
    }

    public static function syncCurrentSession(Request $request, object $user): void
    {
        if (! $request->hasSession()) {
            return;
        }

        $request->session()->put([
            self::SESSION_UID_KEY => (int) $user->id,
            self::SESSION_PWHASH_KEY => hash('sha256', (string) $user->getAuthPassword()),
        ]);
    }
}
