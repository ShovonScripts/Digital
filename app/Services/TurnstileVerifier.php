<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TurnstileVerifier
{
    public const SERVICE_NAME = 'cloudflare_turnstile';

    private const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

    public static function breaker(): CircuitBreaker
    {
        return new CircuitBreaker(
            self::SERVICE_NAME,
            max(1, (int) config('monitoring.turnstile.circuit_failure_threshold', 5)),
            max(5, (int) config('monitoring.turnstile.circuit_cooldown_seconds', 60)),
        );
    }

    /**
     * @return array{ok: bool, reason: string}
     */
    public function verify(string $responseToken, ?string $remoteIp = null): array
    {
        $breaker = self::breaker();
        $failOpen = (bool) config('monitoring.turnstile.fail_open', false);

        if (! $breaker->allowsRequest()) {
            Log::warning('turnstile.circuit_open', [
                'service' => self::SERVICE_NAME,
                'fail_open' => $failOpen,
                'ip' => $remoteIp,
            ]);

            return $failOpen
                ? ['ok' => true, 'reason' => 'circuit_open_fail_open']
                : ['ok' => false, 'reason' => 'unavailable'];
        }

        $connectTimeout = max(0.5, (float) config('monitoring.turnstile.connect_timeout', 2));
        $timeout = max(1.0, (float) config('monitoring.turnstile.timeout', 3));
        $retries = max(0, (int) config('monitoring.turnstile.retries', 2));
        $retryDelayMs = max(0, (int) config('monitoring.turnstile.retry_delay_ms', 200));

        try {
            $request = Http::asForm()
                ->connectTimeout($connectTimeout)
                ->timeout($timeout);

            if ($retries > 0) {
                $request = $request->retry(
                    1 + $retries,
                    $retryDelayMs,
                    static fn (\Throwable $e): bool => $e instanceof ConnectionException
                        || ($e instanceof RequestException && $e->response->serverError()),
                    throw: false,
                );
            }

            $response = $request->post(self::VERIFY_URL, [
                'secret' => config('services.turnstile.secret_key'),
                'response' => $responseToken,
                'remoteip' => $remoteIp,
            ]);

            if ($response->serverError()) {
                $breaker->recordFailure();
                Log::warning('turnstile.upstream_error', [
                    'status' => $response->status(),
                    'ip' => $remoteIp,
                ]);

                return $failOpen
                    ? ['ok' => true, 'reason' => 'upstream_error_fail_open']
                    : ['ok' => false, 'reason' => 'unavailable'];
            }

            $payload = $response->json();
            if (! $response->ok() || ! is_array($payload)) {
                $breaker->recordFailure();
                Log::warning('turnstile.invalid_response', [
                    'status' => $response->status(),
                    'ip' => $remoteIp,
                ]);

                return ['ok' => false, 'reason' => 'invalid'];
            }

            // Upstream responded cleanly — reset circuit even if the visitor token itself failed.
            $breaker->recordSuccess();

            if (($payload['success'] ?? false) !== true) {
                Log::info('turnstile.verification_rejected', [
                    'ip' => $remoteIp,
                    'error_codes' => array_slice((array) ($payload['error-codes'] ?? []), 0, 5),
                ]);

                return ['ok' => false, 'reason' => 'invalid'];
            }

            return ['ok' => true, 'reason' => 'verified'];
        } catch (\Throwable $e) {
            $breaker->recordFailure($e);
            Log::warning('turnstile.unavailable', [
                'exception' => $e::class,
                'ip' => $remoteIp,
                'fail_open' => $failOpen,
            ]);

            return $failOpen
                ? ['ok' => true, 'reason' => 'exception_fail_open']
                : ['ok' => false, 'reason' => 'unavailable'];
        }
    }
}
