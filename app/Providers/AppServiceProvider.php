<?php

namespace App\Providers;

use App\Models\OutboundLog;
use App\Models\User;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Http\Request;
use Illuminate\Mail\Events\MessageSent;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Model::preventLazyLoading(! app()->isProduction());

        $this->configureTrustedProxies();

        if (app()->isProduction()) {
            URL::forceScheme('https');
        }

        $this->configureRateLimiters();
        $this->configureSlowQueryLogging();
        $this->configureOutboundMailLogging();
    }

    private function configureOutboundMailLogging(): void
    {
        Event::listen(MessageSent::class, static function (MessageSent $event): void {
            $toAddresses = [];
            foreach ($event->message->getTo() as $addr) {
                $toAddresses[] = $addr->getAddress();
            }
            $recipient = $toAddresses[0] ?? 'unknown';
            $subject = (string) ($event->message->getSubject() ?? 'Email');
            OutboundLog::recordSafe('mail', $recipient, $subject, 'sent');
        });
    }

    private function configureTrustedProxies(): void
    {
        $configured = config('app.trusted_proxies');
        if (! is_string($configured)) {
            TrustProxies::at(is_array($configured) ? $configured : []);

            return;
        }

        $trimmed = trim($configured);
        if ($trimmed === '') {
            TrustProxies::at([]);

            return;
        }

        if ($trimmed === '*') {
            TrustProxies::at('*');

            return;
        }

        $proxies = array_values(array_filter(array_map('trim', explode(',', $trimmed))));
        TrustProxies::at($proxies);
    }

    private function configureSlowQueryLogging(): void
    {
        $thresholdMs = (int) config('monitoring.slow_query_ms', 500);
        if ($thresholdMs <= 0) {
            return;
        }

        DB::listen(static function (QueryExecuted $query) use ($thresholdMs): void {
            if ($query->time < $thresholdMs) {
                return;
            }

            // Log parameterized SQL only — never raw bindings (which may contain PII/secrets).
            Log::warning('db.slow_query', [
                'connection' => $query->connectionName,
                'duration_ms' => round($query->time, 2),
                'threshold_ms' => $thresholdMs,
                'sql' => Str::limit($query->sql, 300, '...'),
            ]);
        });
    }

    private function configureRateLimiters(): void
    {
        $blockedResponse = static function (string $limiter, string $message) {
            return static function (Request $request, array $headers) use ($limiter, $message) {
                $user = $request->user();
                $emailInput = $request->input('email', '');
                $rawEmail = is_string($emailInput) ? Str::lower(trim($emailInput)) : '';

                Log::warning('abuse.rate_limited', [
                    'limiter' => $limiter,
                    'ip' => $request->ip(),
                    'user_id' => $user?->id,
                    'role' => $user?->role,
                    'email_hash' => $rawEmail !== '' ? substr(hash('sha256', $rawEmail), 0, 16) : null,
                    'path' => $request->path(),
                    'method' => $request->method(),
                    'retry_after' => (int) ($headers['Retry-After'] ?? 60),
                    'user_agent' => Str::limit((string) $request->userAgent(), 160, ''),
                ]);

                if ($request->expectsJson()) {
                    return response()->json([
                        'message' => $message,
                        'retry_after' => (int) ($headers['Retry-After'] ?? 60),
                    ], 429, $headers);
                }

                if ($request->isMethod('GET') && ! $request->header('X-Inertia')) {
                    return response()->view('errors.429', ['message' => $message], 429, $headers);
                }

                return response($message, 429, $headers);
            };
        };

        // Generous public browsing limit (protects against scraper floods without blocking prefetch/real users)
        RateLimiter::for('public-read', static function (Request $request) use ($blockedResponse) {
            return Limit::perMinute(180)
                ->by('pub-read:'.$request->ip())
                ->response($blockedResponse('public-read', 'Too many requests. Please slow down and try again shortly.'));
        });

        // Public search & filter endpoints (LIKE queries on /insights, /work)
        RateLimiter::for('public-search', static function (Request $request) use ($blockedResponse) {
            return Limit::perMinute(60)
                ->by('pub-search:'.$request->ip())
                ->response($blockedResponse('public-search', 'Too many search requests. Please wait a moment and try again.'));
        });

        // Strategy Audit intake form (layered per-IP burst, hourly cap, and per-email cap)
        RateLimiter::for('audit-submit', static function (Request $request) use ($blockedResponse) {
            $ip = (string) $request->ip();
            $emailInput = $request->input('email', '');
            $email = is_string($emailInput) ? Str::lower(trim($emailInput)) : '';
            $handler = $blockedResponse('audit-submit', 'Too many consultation submissions. Please wait a moment before trying again.');

            $limits = [
                Limit::perMinute(8)->by("audit-ip-min:{$ip}")->response($handler),
                Limit::perHour(30)->by("audit-ip-hr:{$ip}")->response($handler),
            ];

            if ($email !== '') {
                $limits[] = Limit::perMinutes(10, 6)->by("audit-email:{$email}|{$ip}")->response($handler);
            }

            return $limits;
        });

        // Login route outer IP guard (AuthController enforces 5/min per email+IP lockout)
        RateLimiter::for('auth-login', static function (Request $request) use ($blockedResponse) {
            return Limit::perMinute(20)
                ->by('auth-login-ip:'.$request->ip())
                ->response($blockedResponse('auth-login', 'Too many sign-in attempts from this network. Please wait a minute and try again.'));
        });

        // Password recovery & reset routes
        RateLimiter::for('auth-password-reset', static function (Request $request) use ($blockedResponse) {
            $ip = (string) $request->ip();
            $emailInput = $request->input('email', '');
            $email = is_string($emailInput) ? Str::lower(trim($emailInput)) : '';
            $handler = $blockedResponse('auth-password-reset', 'Too many password recovery attempts. Please wait before trying again.');

            $limits = [
                Limit::perMinute(10)->by("pw-ip:{$ip}")->response($handler),
            ];

            if ($email !== '') {
                $limits[] = Limit::perHour(10)->by("pw-email:{$email}")->response($handler);
            }

            return $limits;
        });

        // Authenticated Command Desk limits scaled by user role
        RateLimiter::for('admin-general', static function (Request $request) use ($blockedResponse) {
            $user = $request->user();
            if (! $user) {
                return Limit::perMinute(60)
                    ->by('admin-guest:'.$request->ip())
                    ->response($blockedResponse('admin-general', 'Too many requests. Please wait a moment.'));
            }

            $perMinute = match ($user->role) {
                User::ROLE_SUPER_ADMIN => 240,
                User::ROLE_CONSULTANT, User::ROLE_PROJECT_MANAGER, User::ROLE_FINANCE => 180,
                User::ROLE_EDITOR => 150,
                default => 90,
            };

            return Limit::perMinute($perMinute)
                ->by("admin-user:{$user->id}")
                ->response($blockedResponse('admin-general', 'Too many rapid requests. Please wait a moment and try again.'));
        });

        // Sensitive admin operations (exports, password resets, conversions, proposal sending)
        RateLimiter::for('admin-sensitive', static function (Request $request) use ($blockedResponse) {
            $key = $request->user() ? 'admin-sens-u:'.$request->user()->id : 'admin-sens-ip:'.$request->ip();

            return Limit::perMinute(15)
                ->by($key)
                ->response($blockedResponse('admin-sensitive', 'Rate limit reached for sensitive actions. Please wait a minute and retry.'));
        });

        // Health probe endpoints (separate bucket from browsing)
        RateLimiter::for('health-check', static function (Request $request) {
            return Limit::perMinute(120)->by('health:'.$request->ip());
        });

        // Browser error reporting beacon (strictly capped to prevent log flooding)
        RateLimiter::for('client-errors', static function (Request $request) {
            return Limit::perMinute(20)->by('client-err:'.$request->ip());
        });
    }
}
