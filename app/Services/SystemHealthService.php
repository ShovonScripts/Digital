<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class SystemHealthService
{
    /**
     * Fast zero-I/O liveness probe payload.
     *
     * @return array<string, mixed>
     */
    public function liveness(?string $requestId = null): array
    {
        return array_filter([
            'status' => 'ok',
            'service' => config('app.name', 'NDC Platform'),
            'timestamp' => now()->toIso8601String(),
            'request_id' => $requestId,
        ], static fn (mixed $v): bool => $v !== null);
    }

    /**
     * Public-safe readiness probe checking critical dependencies without leaking credentials,
     * hostnames, filesystem paths, or raw exception messages.
     *
     * @return array{status: string, checks: array<string, array{status: string, latency_ms: float}>, timestamp: string, request_id: ?string}
     */
    public function readiness(?string $requestId = null): array
    {
        $checks = [
            'database' => $this->checkDatabase(),
            'cache' => $this->checkCache(),
            'storage' => $this->checkStorage(),
        ];

        $allHealthy = collect($checks)->every(static fn (array $c): bool => $c['status'] === 'ok');

        return [
            'status' => $allHealthy ? 'ok' : 'degraded',
            'checks' => $checks,
            'timestamp' => now()->toIso8601String(),
            'request_id' => $requestId,
        ];
    }

    /**
     * Detailed operational diagnostics intended for authenticated Super Admins and CLI only.
     * Never returns secrets, credentials, DSNs, or raw log lines.
     *
     * @return array<string, mixed>
     */
    public function diagnostics(?string $requestId = null): array
    {
        $readiness = $this->readiness($requestId);
        $queue = $this->checkQueue();
        $breakers = [
            TurnstileVerifier::SERVICE_NAME => TurnstileVerifier::breaker()->state(),
        ];
        $recentLogErrors = $this->countRecentLogErrors();

        $warnings = [];
        if ($readiness['status'] !== 'ok') {
            $warnings[] = 'One or more critical dependencies failed readiness checks.';
        }
        if ($queue['failed_threshold_exceeded']) {
            $warnings[] = "Failed queue jobs ({$queue['failed_jobs']}) reached alert threshold.";
        }
        if ($queue['backlog_threshold_exceeded']) {
            $warnings[] = "Pending queue backlog ({$queue['pending_jobs']}) reached alert threshold.";
        }
        if (($breakers[TurnstileVerifier::SERVICE_NAME]['state'] ?? '') === CircuitBreaker::STATE_OPEN) {
            $warnings[] = 'Cloudflare Turnstile circuit breaker is currently OPEN.';
        }

        return [
            'status' => $readiness['status'],
            'healthy' => $readiness['status'] === 'ok'
                && ! $queue['failed_threshold_exceeded']
                && ! $queue['backlog_threshold_exceeded'],
            'checks' => $readiness['checks'],
            'queue' => $queue,
            'circuit_breakers' => $breakers,
            'recent_log_errors' => $recentLogErrors,
            'runtime' => [
                'php_version' => PHP_VERSION,
                'laravel_version' => app()->version(),
                'environment' => app()->environment(),
                'debug_mode' => (bool) config('app.debug'),
                'log_channel' => config('logging.default'),
                'queue_connection' => config('queue.default'),
                'cache_store' => config('cache.default'),
                'session_driver' => config('session.driver'),
                'mail_mailer' => config('mail.default'),
                'mail_timeout' => (int) config('mail.mailers.smtp.timeout', 0),
                'turnstile_enabled' => filled(config('services.turnstile.site_key')) && filled(config('services.turnstile.secret_key')),
            ],
            'warnings' => $warnings,
            'timestamp' => now()->toIso8601String(),
            'request_id' => $requestId,
        ];
    }

    /**
     * @return array{status: string, latency_ms: float}
     */
    private function checkDatabase(): array
    {
        $start = hrtime(true);
        try {
            DB::select('SELECT 1');

            return [
                'status' => 'ok',
                'latency_ms' => round((hrtime(true) - $start) / 1_000_000, 2),
            ];
        } catch (\Throwable) {
            return [
                'status' => 'error',
                'latency_ms' => round((hrtime(true) - $start) / 1_000_000, 2),
            ];
        }
    }

    /**
     * @return array{status: string, latency_ms: float}
     */
    private function checkCache(): array
    {
        $start = hrtime(true);
        $probeKey = 'ndc_health_probe_'.Str::random(12);
        $token = Str::random(16);

        try {
            Cache::put($probeKey, $token, 10);
            $matched = Cache::get($probeKey) === $token;
            Cache::forget($probeKey);

            return [
                'status' => $matched ? 'ok' : 'error',
                'latency_ms' => round((hrtime(true) - $start) / 1_000_000, 2),
            ];
        } catch (\Throwable) {
            return [
                'status' => 'error',
                'latency_ms' => round((hrtime(true) - $start) / 1_000_000, 2),
            ];
        }
    }

    /**
     * @return array{status: string, latency_ms: float}
     */
    private function checkStorage(): array
    {
        $start = hrtime(true);
        $dirs = [
            storage_path('logs'),
            storage_path('framework/views'),
            storage_path('framework/cache'),
            storage_path('framework/sessions'),
            storage_path('app/public'),
            base_path('bootstrap/cache'),
        ];

        foreach ($dirs as $dir) {
            if (! is_dir($dir) || ! is_writable($dir)) {
                return [
                    'status' => 'error',
                    'latency_ms' => round((hrtime(true) - $start) / 1_000_000, 2),
                ];
            }
        }

        return [
            'status' => 'ok',
            'latency_ms' => round((hrtime(true) - $start) / 1_000_000, 2),
        ];
    }

    /**
     * @return array{connection: string, pending_jobs: ?int, failed_jobs: ?int, backlog_threshold: int, failed_threshold: int, backlog_threshold_exceeded: bool, failed_threshold_exceeded: bool}
     */
    private function checkQueue(): array
    {
        $connection = (string) config('queue.default', 'sync');
        $backlogThreshold = (int) config('monitoring.queue_backlog_warning', 50);
        $failedThreshold = (int) config('monitoring.failed_jobs_warning', 1);

        $pending = null;
        $failed = null;

        try {
            if ($connection === 'database' && Schema::hasTable((string) config('queue.connections.database.table', 'jobs'))) {
                $pending = DB::table((string) config('queue.connections.database.table', 'jobs'))->count();
            }
            $failedTable = (string) config('queue.failed.table', 'failed_jobs');
            if (Schema::hasTable($failedTable)) {
                $failed = DB::table($failedTable)->count();
            }
        } catch (\Throwable) {
            // Non-fatal in diagnostics
        }

        return [
            'connection' => $connection,
            'pending_jobs' => $pending,
            'failed_jobs' => $failed,
            'backlog_threshold' => $backlogThreshold,
            'failed_threshold' => $failedThreshold,
            'backlog_threshold_exceeded' => $pending !== null && $pending >= $backlogThreshold,
            'failed_threshold_exceeded' => $failed !== null && $failed >= $failedThreshold,
        ];
    }

    /**
     * Reads only the trailing bytes of the active log files to keep diagnostics O(1).
     *
     * @return array{errors_in_tail: int, warnings_in_tail: int, scanned_file: ?string}
     */
    private function countRecentLogErrors(): array
    {
        $maxBytes = max(16384, (int) config('monitoring.log_tail_bytes', 262144));
        $candidates = [
            storage_path('logs/errors-'.now()->toDateString().'.log'),
            storage_path('logs/structured-'.now()->toDateString().'.log'),
            storage_path('logs/laravel-'.now()->toDateString().'.log'),
            storage_path('logs/laravel.log'),
        ];

        $file = collect($candidates)->first(static fn (string $path): bool => is_file($path) && is_readable($path));
        if (! $file) {
            return ['errors_in_tail' => 0, 'warnings_in_tail' => 0, 'scanned_file' => null];
        }

        $size = (int) filesize($file);
        $offset = max(0, $size - $maxBytes);
        $fp = @fopen($file, 'rb');
        if ($fp === false) {
            return ['errors_in_tail' => 0, 'warnings_in_tail' => 0, 'scanned_file' => null];
        }

        try {
            if ($offset > 0) {
                fseek($fp, $offset);
            }
            $chunk = (string) stream_get_contents($fp);
        } finally {
            fclose($fp);
        }

        $errors = preg_match_all('/(\.ERROR:|\.CRITICAL:|\.ALERT:|\.EMERGENCY:|"level_name":"(?:ERROR|CRITICAL|ALERT|EMERGENCY)")/', $chunk);
        $warnings = preg_match_all('/(\.WARNING:|"level_name":"WARNING")/', $chunk);

        return [
            'errors_in_tail' => $errors === false ? 0 : $errors,
            'warnings_in_tail' => $warnings === false ? 0 : $warnings,
            'scanned_file' => basename($file),
        ];
    }
}
