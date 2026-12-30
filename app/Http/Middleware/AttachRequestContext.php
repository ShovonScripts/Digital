<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Context;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class AttachRequestContext
{
    private const VALID_REQUEST_ID = '/^[A-Za-z0-9\-_]{8,64}$/';

    public function handle(Request $request, Closure $next): Response
    {
        // Generate a fresh per-request CSP nonce before views render.
        Vite::useCspNonce(base64_encode(random_bytes(16)));

        $incomingId = trim((string) $request->headers->get('X-Request-Id', ''));
        $requestId = ($incomingId !== '' && preg_match(self::VALID_REQUEST_ID, $incomingId) === 1)
            ? $incomingId
            : (string) Str::uuid();

        $request->attributes->set('request_id', $requestId);

        $safePath = preg_replace(
            '#(/reset-password/)[^/?&\s"\']+#i',
            '$1[REDACTED]',
            '/'.ltrim($request->path(), '/')
        ) ?? '/'.ltrim($request->path(), '/');

        Context::add([
            'request_id' => $requestId,
            'method' => $request->method(),
            'path' => Str::limit($safePath, 120, ''),
            'ip' => $request->ip(),
        ]);

        $startedAt = hrtime(true);

        /** @var Response $response */
        $response = $next($request);

        $response->headers->set('X-Request-Id', $requestId);

        $durationMs = round((hrtime(true) - $startedAt) / 1_000_000, 1);
        $slowThreshold = (int) config('monitoring.slow_request_ms', 1500);

        if ($slowThreshold > 0 && $durationMs >= $slowThreshold && ! $request->is('health/*')) {
            $user = $request->user();
            Log::warning('perf.slow_request', [
                'route' => $request->route()?->getName(),
                'status' => $response->getStatusCode(),
                'duration_ms' => $durationMs,
                'threshold_ms' => $slowThreshold,
                'user_id' => $user?->id,
                'role' => $user?->role,
            ]);
        }

        return $response;
    }
}
