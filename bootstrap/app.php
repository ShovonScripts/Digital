<?php

use App\Http\Middleware\AttachRequestContext;
use App\Http\Middleware\CompressResponse;
use App\Http\Middleware\EnforceSessionValidity;
use App\Http\Middleware\EnsureAdminRole;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\SecurityHeaders;
use App\Http\Middleware\TrackPublicAnalytics;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->prepend(AttachRequestContext::class);

        $middleware->web(prepend: [
            CompressResponse::class,
        ], append: [
            EnforceSessionValidity::class,
            HandleInertiaRequests::class,
            SecurityHeaders::class,
            TrackPublicAnalytics::class,
        ]);

        $middleware->alias([
            'role' => EnsureAdminRole::class,
        ]);

        $middleware->redirectGuestsTo('/admin/login');
        $middleware->redirectUsersTo('/admin');
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->dontReportDuplicates();

        $exceptions->context(function (): array {
            $request = app()->bound('request') ? request() : null;
            $user = $request?->user();

            return array_filter([
                'request_id' => $request?->attributes->get('request_id'),
                'route' => $request?->route()?->getName(),
                'user_id' => $user?->id,
                'role' => $user?->role,
            ], static fn (mixed $v): bool => $v !== null);
        });

        $exceptions->respond(function (Response $response, Throwable $e, Request $request): Response {
            $requestId = (string) ($request->attributes->get('request_id') ?: Str::uuid());
            $request->attributes->set('request_id', $requestId);
            $response->headers->set('X-Request-Id', $requestId);

            $status = $response->getStatusCode();

            if ($status === 403 || $status === 419) {
                $user = $request->user();
                Log::warning($status === 403 ? 'security.authorization_denied' : 'http.csrf_expired', [
                    'request_id' => $requestId,
                    'status' => $status,
                    'path' => Str::limit('/'.ltrim($request->path(), '/'), 120, ''),
                    'method' => $request->method(),
                    'ip' => $request->ip(),
                    'user_id' => $user?->id,
                    'role' => $user?->role,
                ]);
            }

            // Never leak raw exception messages or traces on unexpected JSON errors when debug is off.
            if ($request->expectsJson() && ! $request->header('X-Inertia') && $status !== 422) {
                if ($status >= 500 && ! config('app.debug')) {
                    return response()->json([
                        'message' => 'An unexpected server error occurred. Please try again shortly.',
                        'code' => $status,
                        'request_id' => $requestId,
                    ], $status, ['X-Request-Id' => $requestId]);
                }

                if (in_array($status, [401, 403, 404, 419], true)) {
                    $safeMessages = [
                        401 => 'Authentication required.',
                        403 => 'You do not have permission to perform this action.',
                        404 => 'The requested resource could not be found.',
                        419 => 'Your session has expired. Refresh the page and try again.',
                    ];

                    return response()->json([
                        'message' => $safeMessages[$status],
                        'code' => $status,
                        'request_id' => $requestId,
                    ], $status, ['X-Request-Id' => $requestId]);
                }
            }

            return $response;
        });
    })->create();
