<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

/**
 * Cache-backed circuit breaker with closed -> open -> half_open transitions.
 * Protects request paths from repeatedly stalling on an unresponsive dependency.
 */
class CircuitBreaker
{
    public const STATE_CLOSED = 'closed';

    public const STATE_OPEN = 'open';

    public const STATE_HALF_OPEN = 'half_open';

    public function __construct(
        private readonly string $service,
        private readonly int $failureThreshold = 5,
        private readonly int $cooldownSeconds = 60,
    ) {}

    public function allowsRequest(): bool
    {
        try {
            $state = (string) Cache::get($this->key('state'), self::STATE_CLOSED);

            if ($state === self::STATE_CLOSED || $state === self::STATE_HALF_OPEN) {
                return true;
            }

            $openedAt = (int) Cache::get($this->key('opened_at'), 0);
            if ($openedAt > 0 && (time() - $openedAt) >= $this->cooldownSeconds) {
                Cache::put($this->key('state'), self::STATE_HALF_OPEN, $this->stateTtl());
                Log::info('circuit_breaker.half_open', [
                    'service' => $this->service,
                    'cooldown_seconds' => $this->cooldownSeconds,
                ]);

                return true;
            }

            return false;
        } catch (\Throwable $e) {
            // If cache store itself is degraded, do not deadlock upstream requests.
            Log::warning('circuit_breaker.cache_unavailable', [
                'service' => $this->service,
                'exception' => $e::class,
            ]);

            return true;
        }
    }

    public function recordSuccess(): void
    {
        try {
            $previousState = (string) Cache::get($this->key('state'), self::STATE_CLOSED);
            Cache::forget($this->key('failures'));
            Cache::forget($this->key('opened_at'));

            if ($previousState !== self::STATE_CLOSED) {
                Cache::forget($this->key('state'));
                Log::info('circuit_breaker.closed', [
                    'service' => $this->service,
                    'previous_state' => $previousState,
                ]);
            }
        } catch (\Throwable) {
            // Non-fatal
        }
    }

    public function recordFailure(?\Throwable $cause = null): void
    {
        try {
            $previousState = (string) Cache::get($this->key('state'), self::STATE_CLOSED);

            if ($previousState === self::STATE_HALF_OPEN) {
                $this->trip($this->failureThreshold, $cause);

                return;
            }

            $failuresKey = $this->key('failures');
            Cache::add($failuresKey, 0, $this->stateTtl());
            $failures = Cache::increment($failuresKey);
            if (! is_int($failures) || $failures <= 0) {
                $failures = (int) Cache::get($failuresKey, 0) + 1;
                Cache::put($failuresKey, $failures, $this->stateTtl());
            }

            if ($failures >= $this->failureThreshold && $previousState !== self::STATE_OPEN) {
                $this->trip($failures, $cause);
            }
        } catch (\Throwable) {
            // Non-fatal
        }
    }

    /**
     * @return array{service: string, state: string, failures: int, threshold: int, retry_after_seconds: int}
     */
    public function state(): array
    {
        try {
            $state = (string) Cache::get($this->key('state'), self::STATE_CLOSED);
            $failures = (int) Cache::get($this->key('failures'), 0);
            $openedAt = (int) Cache::get($this->key('opened_at'), 0);

            $retryAfter = 0;
            if ($state === self::STATE_OPEN && $openedAt > 0) {
                $remaining = $this->cooldownSeconds - (time() - $openedAt);
                if ($remaining <= 0) {
                    $state = self::STATE_HALF_OPEN;
                } else {
                    $retryAfter = $remaining;
                }
            }

            return [
                'service' => $this->service,
                'state' => $state,
                'failures' => $failures,
                'threshold' => $this->failureThreshold,
                'retry_after_seconds' => $retryAfter,
            ];
        } catch (\Throwable) {
            return [
                'service' => $this->service,
                'state' => 'unknown',
                'failures' => 0,
                'threshold' => $this->failureThreshold,
                'retry_after_seconds' => 0,
            ];
        }
    }

    private function trip(int $failures, ?\Throwable $cause): void
    {
        $ttl = $this->stateTtl();
        Cache::put($this->key('state'), self::STATE_OPEN, $ttl);
        Cache::put($this->key('opened_at'), time(), $ttl);
        Cache::put($this->key('failures'), $failures, $ttl);

        Log::warning('circuit_breaker.opened', array_filter([
            'service' => $this->service,
            'failures' => $failures,
            'threshold' => $this->failureThreshold,
            'cooldown_seconds' => $this->cooldownSeconds,
            'exception' => $cause ? $cause::class : null,
        ], static fn (mixed $v): bool => $v !== null));
    }

    private function key(string $suffix): string
    {
        return "ndc_cb:{$this->service}:{$suffix}";
    }

    private function stateTtl(): int
    {
        return max(300, $this->cooldownSeconds * 5);
    }
}
