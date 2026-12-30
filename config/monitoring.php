<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Performance & Anomaly Thresholds
    |--------------------------------------------------------------------------
    */

    'slow_request_ms' => (int) env('MONITOR_SLOW_REQUEST_MS', 1500),

    'slow_query_ms' => (int) env('MONITOR_SLOW_QUERY_MS', 500),

    'queue_backlog_warning' => (int) env('MONITOR_QUEUE_BACKLOG_WARNING', 50),

    'failed_jobs_warning' => (int) env('MONITOR_FAILED_JOBS_WARNING', 1),

    'log_tail_bytes' => (int) env('MONITOR_LOG_TAIL_BYTES', 262144),

    /*
    |--------------------------------------------------------------------------
    | External Dependency Resilience (Timeouts, Retries, Circuit Breaker)
    |--------------------------------------------------------------------------
    */

    'turnstile' => [
        'connect_timeout' => (float) env('TURNSTILE_CONNECT_TIMEOUT', 2),
        'timeout' => (float) env('TURNSTILE_TIMEOUT', 3),
        'retries' => (int) env('TURNSTILE_RETRIES', 2),
        'retry_delay_ms' => (int) env('TURNSTILE_RETRY_DELAY_MS', 200),
        'fail_open' => filter_var(env('TURNSTILE_FAIL_OPEN', false), FILTER_VALIDATE_BOOLEAN),
        'circuit_failure_threshold' => (int) env('TURNSTILE_CIRCUIT_THRESHOLD', 5),
        'circuit_cooldown_seconds' => (int) env('TURNSTILE_CIRCUIT_COOLDOWN', 60),
    ],

];
