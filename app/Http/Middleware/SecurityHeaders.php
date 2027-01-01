<?php

namespace App\Http\Middleware;

use App\Models\SiteSetting;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Vite;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->remove('X-Powered-By');
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', 'SAMEORIGIN');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');

        $isAdmin = $request->is('admin') || $request->is('admin/*');
        if ($isAdmin) {
            $response->headers->set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
            $response->headers->set('Pragma', 'no-cache');
        }

        if (app()->isProduction() && $request->isSecure()) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }

        // Apply balanced CSP in non-HMR mode (permits compiled Vite assets, Google Fonts, YouTube/Vimeo embeds, and optional GA4 on public routes)
        if (! file_exists(public_path('hot'))) {
            $ga4Id = ! $isAdmin ? trim((string) (SiteSetting::getAllCached()['ga4_measurement_id'] ?? '')) : '';
            $hasValidGa4 = $ga4Id !== '' && preg_match('/^G-[A-Z0-9]{4,20}$/', $ga4Id) === 1;

            $turnstileEnabled = filled(config('services.turnstile.site_key')) && filled(config('services.turnstile.secret_key'));
            $nonce = Vite::cspNonce();
            $nonceDirective = $nonce ? " 'nonce-{$nonce}'" : '';

            $scriptSrc = "script-src 'self'{$nonceDirective}"
                .($hasValidGa4 ? ' https://www.googletagmanager.com' : '')
                .($turnstileEnabled ? ' https://challenges.cloudflare.com' : '');
            $connectSrc = "connect-src 'self'"
                .($hasValidGa4 ? ' https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com' : '')
                .($turnstileEnabled ? ' https://challenges.cloudflare.com' : '');
            $frameSrc = "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com"
                .($turnstileEnabled ? ' https://challenges.cloudflare.com' : '');

            $csp = implode('; ', [
                "default-src 'self'",
                $scriptSrc,
                "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
                "font-src 'self' data: https://fonts.gstatic.com",
                "img-src 'self' data: blob: https:",
                "media-src 'self' blob: https:",
                $frameSrc,
                $connectSrc,
                "manifest-src 'self'",
                "worker-src 'self'",
                "form-action 'self'",
                "object-src 'none'",
                "base-uri 'self'",
                "frame-ancestors 'self'",
            ]);
            $response->headers->set('Content-Security-Policy', $csp);
        }

        return $response;
    }
}
