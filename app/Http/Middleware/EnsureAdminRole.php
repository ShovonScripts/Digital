<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            if ($request->expectsJson() && ! $request->header('X-Inertia')) {
                return response()->json(['message' => 'Authentication required.'], 401);
            }

            return redirect()->route('admin.login');
        }

        if (! $user->is_active) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            if ($request->expectsJson() && ! $request->header('X-Inertia')) {
                return response()->json(['message' => 'This account has been deactivated.'], 403);
            }

            return redirect()->route('admin.login')->with('error', 'This account has been deactivated.');
        }

        if (! empty($roles) && ! $user->hasRole(...$roles)) {
            abort(403, 'Your account role does not have permission to access this module.');
        }

        return $next($request);
    }
}
