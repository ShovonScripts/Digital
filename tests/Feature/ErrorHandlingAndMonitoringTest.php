<?php

namespace Tests\Feature;

use App\Logging\RedactSensitiveDataProcessor;
use App\Models\User;
use App\Services\CircuitBreaker;
use App\Services\TurnstileVerifier;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;
use Monolog\Formatter\JsonFormatter;
use Monolog\Level;
use Monolog\LogRecord;
use Tests\TestCase;

class ErrorHandlingAndMonitoringTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_request_id_propagation_and_injection_guard(): void
    {
        $validId = 'req-test-12345678';
        $this->withHeaders(['X-Request-Id' => $validId])
            ->get('/health/live')
            ->assertOk()
            ->assertHeader('X-Request-Id', $validId)
            ->assertJsonPath('request_id', $validId);

        $badResp = $this->withHeaders(['X-Request-Id' => "bad id\r\ninjected"])
            ->get('/health/live')
            ->assertOk();

        $generated = (string) $badResp->headers->get('X-Request-Id');
        $this->assertNotSame("bad id\r\ninjected", $generated);
        $this->assertMatchesRegularExpression('/^[A-Za-z0-9\-_]{8,64}$/', $generated);
    }

    public function test_structured_logging_config_and_sensitive_data_redaction(): void
    {
        $this->assertSame(JsonFormatter::class, config('logging.channels.structured.formatter'));
        $this->assertSame(JsonFormatter::class, config('logging.channels.errors.formatter'));
        $this->assertGreaterThan(0, (int) config('mail.mailers.smtp.timeout'));

        $processor = new RedactSensitiveDataProcessor;
        $record = new LogRecord(
            datetime: new \DateTimeImmutable,
            channel: 'structured',
            level: Level::Error,
            message: 'Reset failed for https://example.com/reset?token=supersecret123 Bearer abc.def.ghi',
            context: [
                'password' => 'PlainPassword!',
                'nested' => [
                    'api_key' => 'sk-live-secret',
                    'authorization' => 'Bearer xyz',
                    'safe' => 'visible',
                ],
                'exception' => new \RuntimeException('boom secret?password=123'),
            ],
        );

        $clean = $processor($record);

        $this->assertStringNotContainsString('supersecret123', $clean->message);
        $this->assertStringNotContainsString('abc.def.ghi', $clean->message);
        $this->assertSame('[REDACTED]', $clean->context['password']);
        $this->assertSame('[REDACTED]', $clean->context['nested']['api_key']);
        $this->assertSame('[REDACTED]', $clean->context['nested']['authorization']);
        $this->assertSame('visible', $clean->context['nested']['safe']);
        $this->assertIsArray($clean->context['exception']);
        $this->assertSame(\RuntimeException::class, $clean->context['exception']['class']);
        $this->assertStringContainsString('[REDACTED]', $clean->context['exception']['message']);
    }

    public function test_health_endpoints_and_super_admin_diagnostics_rbac(): void
    {
        $this->getJson('/health/live')
            ->assertOk()
            ->assertHeader('Cache-Control', 'must-revalidate, no-cache, no-store, private')
            ->assertJsonStructure(['status', 'service', 'timestamp', 'request_id'])
            ->assertJsonPath('status', 'ok');

        $ready = $this->getJson('/health/ready')
            ->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonStructure([
                'status',
                'checks' => [
                    'database' => ['status', 'latency_ms'],
                    'cache' => ['status', 'latency_ms'],
                    'storage' => ['status', 'latency_ms'],
                ],
                'timestamp',
                'request_id',
            ]);

        $ready->assertJsonMissingPath('runtime');
        $ready->assertJsonMissingPath('queue');

        // Diagnostics endpoint restricted to authenticated Super Admin only
        $this->get('/admin/system-health')->assertRedirect('/admin/login');

        $editor = User::where('role', User::ROLE_EDITOR)->first();
        if (! $editor) {
            $editor = (new User)->forceFill([
                'name' => 'Editor User',
                'email' => 'editor-health@ndc-agency.co.uk',
                'password' => 'Pass2027!xyz',
                'role' => User::ROLE_EDITOR,
                'is_active' => true,
            ]);
            $editor->save();
        }
        $this->actingAs($editor)->getJson('/admin/system-health')->assertForbidden();

        $admin = User::where('role', User::ROLE_SUPER_ADMIN)->firstOrFail();
        $this->actingAs($admin)
            ->getJson('/admin/system-health')
            ->assertOk()
            ->assertJsonStructure([
                'status',
                'healthy',
                'checks',
                'queue' => ['connection', 'pending_jobs', 'failed_jobs'],
                'circuit_breakers' => [TurnstileVerifier::SERVICE_NAME],
                'recent_log_errors' => ['errors_in_tail', 'warnings_in_tail'],
                'runtime' => ['php_version', 'laravel_version', 'mail_timeout'],
                'warnings',
            ]);

        $exitCode = Artisan::call('ops:health', ['--json' => true]);
        $this->assertSame(0, $exitCode);
        $decoded = json_decode(Artisan::output(), true);
        $this->assertIsArray($decoded);
        $this->assertSame('ok', $decoded['status']);
    }

    public function test_exception_handling_masks_internal_details_when_debug_is_false(): void
    {
        config(['app.debug' => false]);

        Route::get('/_test-boom', static function (): never {
            throw new \RuntimeException('INTERNAL_DB_PASSWORD_LEAK');
        });

        $resp = $this->getJson('/_test-boom')
            ->assertStatus(500)
            ->assertJsonStructure(['message', 'code', 'request_id']);

        $this->assertStringNotContainsString('INTERNAL_DB_PASSWORD_LEAK', $resp->getContent());
        $this->assertSame($resp->headers->get('X-Request-Id'), $resp->json('request_id'));

        $this->getJson('/definitely-does-not-exist-xyz')
            ->assertStatus(404)
            ->assertJsonPath('code', 404)
            ->assertJsonStructure(['message', 'code', 'request_id']);

        $this->assertFileExists(resource_path('views/errors/419.blade.php'));
        $this->assertFileExists(resource_path('views/errors/429.blade.php'));
    }

    public function test_turnstile_verifier_retries_transient_500_and_trips_circuit_breaker(): void
    {
        Cache::flush();
        config([
            'services.turnstile.site_key' => 'test-site-key',
            'services.turnstile.secret_key' => 'test-secret-key',
            'monitoring.turnstile.retries' => 1,
            'monitoring.turnstile.retry_delay_ms' => 1,
            'monitoring.turnstile.circuit_failure_threshold' => 2,
            'monitoring.turnstile.circuit_cooldown_seconds' => 60,
            'monitoring.turnstile.fail_open' => false,
        ]);

        Http::fakeSequence()
            ->push(['error' => 'upstream down'], 500)
            ->push(['success' => true], 200)
            ->push(['success' => false, 'error-codes' => ['invalid-input-response']], 200)
            ->push(['error' => 'down'], 500)
            ->push(['error' => 'down'], 500)
            ->push(['error' => 'down'], 500)
            ->push(['error' => 'down'], 500);

        $verifier = app(TurnstileVerifier::class);

        // 1) Transient 500 retried -> 200 success
        $this->assertSame(['ok' => true, 'reason' => 'verified'], $verifier->verify('tok-1', '127.0.0.1'));
        $this->assertSame(CircuitBreaker::STATE_CLOSED, TurnstileVerifier::breaker()->state()['state']);

        // 2) Visitor token invalid (200) does NOT trip breaker
        $this->assertSame(['ok' => false, 'reason' => 'invalid'], $verifier->verify('bad-tok', '127.0.0.1'));
        $this->assertSame(0, TurnstileVerifier::breaker()->state()['failures']);

        // 3) Repeated upstream 500s open the circuit breaker
        $this->assertSame(['ok' => false, 'reason' => 'unavailable'], $verifier->verify('tok-2', '127.0.0.1'));
        $this->assertSame(['ok' => false, 'reason' => 'unavailable'], $verifier->verify('tok-3', '127.0.0.1'));
        $this->assertSame(CircuitBreaker::STATE_OPEN, TurnstileVerifier::breaker()->state()['state']);

        // 4) Subsequent call fails fast without hitting Cloudflare again
        $callsBefore = count(Http::recorded());
        $this->assertSame(['ok' => false, 'reason' => 'unavailable'], $verifier->verify('tok-4', '127.0.0.1'));
        $this->assertCount($callsBefore, Http::recorded());
    }

    public function test_client_error_telemetry_validates_sanitizes_and_rate_limits(): void
    {
        Log::spy();

        $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.42'])
            ->postJson('/telemetry/errors', [
                'source' => 'react_boundary',
                'name' => 'ChunkLoadError',
                'message' => 'Failed loading chunk for user@example.com?token=secret999',
                'path' => '/insights?token=leakme',
                'component' => 'InsightsPage',
            ])
            ->assertNoContent();

        Log::shouldHaveReceived('log')
            ->once()
            ->withArgs(function (string $level, string $message, array $context): bool {
                return $level === 'error'
                    && $message === 'frontend.error'
                    && $context['client_path'] === '/insights'
                    && ! str_contains($context['error_message'], 'user@example.com')
                    && ! str_contains($context['error_message'], 'secret999');
            });

        // Invalid source rejected
        $this->postJson('/telemetry/errors', [
            'source' => 'invalid_source',
            'message' => 'hello',
        ])->assertStatus(422);

        // Rate limit enforced at 20/min per IP
        $hit429 = false;
        for ($i = 0; $i < 22; $i++) {
            $resp = $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.99'])
                ->postJson('/telemetry/errors', [
                    'source' => 'window_error',
                    'message' => "Rate test {$i}",
                    'path' => '/',
                ]);
            if ($resp->getStatusCode() === 429) {
                $hit429 = true;
                break;
            }
        }
        $this->assertTrue($hit429);
    }
}
