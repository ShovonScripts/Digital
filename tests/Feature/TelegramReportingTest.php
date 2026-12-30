<?php

namespace Tests\Feature;

use App\Jobs\SendTelegramNotificationJob;
use App\Logging\RedactSensitiveDataProcessor;
use App\Models\AuditLog;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\TelegramNotifier;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;
use Monolog\Level;
use Monolog\LogRecord;
use Tests\TestCase;

class TelegramReportingTest extends TestCase
{
    use RefreshDatabase;

    private const FAKE_TOKEN = '123456789:AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsaw';

    private const FAKE_CHAT_ID = '987654321';

    private User $superAdmin;

    private User $editor;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        TelegramNotifier::clearCache();

        $this->superAdmin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $this->editor = User::factory()->create(['role' => User::ROLE_EDITOR, 'is_active' => true]);
    }

    private function saveValidTelegramConfig(array $overrides = []): void
    {
        $payload = [
            'enabled' => true,
            'bot_token' => self::FAKE_TOKEN,
            'clear_token' => false,
            'chat_id' => self::FAKE_CHAT_ID,
            'notify_new_visitor' => true,
            'notify_page_activity' => true,
            'notify_leads' => true,
            'notify_admin_logins' => true,
            'notify_daily_digest' => true,
            'include_ip' => false,
            'visit_cooldown_minutes' => 30,
            'activity_cooldown_minutes' => 3,
            'daily_report_hour_utc' => 9,
            ...$overrides,
        ];

        $this->actingAs($this->superAdmin)
            ->patch('/admin/settings/telegram', $payload)
            ->assertRedirect()
            ->assertSessionHas('success');
    }

    public function test_rbac_validation_encryption_and_zero_token_leakage(): void
    {
        $this->actingAs($this->editor)
            ->patch('/admin/settings/telegram', ['enabled' => true])
            ->assertForbidden();

        $this->actingAs($this->editor)
            ->post('/admin/settings/telegram/test')
            ->assertForbidden();

        $this->actingAs($this->superAdmin)
            ->patch('/admin/settings/telegram', [
                'enabled' => true,
                'bot_token' => 'invalid-token',
                'chat_id' => 'not valid!',
                'notify_new_visitor' => true,
                'notify_page_activity' => true,
                'notify_leads' => true,
                'notify_admin_logins' => true,
                'notify_daily_digest' => true,
                'include_ip' => false,
                'visit_cooldown_minutes' => 30,
                'activity_cooldown_minutes' => 3,
                'daily_report_hour_utc' => 9,
            ])
            ->assertSessionHasErrors(['bot_token', 'chat_id']);

        $this->saveValidTelegramConfig();

        // Stored encrypted at rest
        $stored = SiteSetting::where('key', 'telegram_bot_token')->value('value');
        $this->assertNotSame(self::FAKE_TOKEN, $stored);
        $this->assertSame(self::FAKE_TOKEN, Crypt::decryptString((string) $stored));

        // Never leaked on public pages
        $homeHtml = $this->get('/')->assertOk()->getContent();
        $this->assertStringNotContainsString(self::FAKE_TOKEN, (string) $homeHtml);
        $this->assertStringNotContainsString(self::FAKE_CHAT_ID, (string) $homeHtml);

        // Never leaked in Admin Settings Inertia props
        $this->actingAs($this->superAdmin)
            ->get('/admin/settings')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Settings')
                ->where('telegram.enabled', true)
                ->where('telegram.has_token', true)
                ->where('telegram.token_source', 'admin')
                ->where('telegram.token_hint', '...Dsaw')
                ->missing('telegram.bot_token')
            );

        // Never leaked in audit logs
        $audit = AuditLog::where('action', 'settings.telegram_updated')->latest('id')->firstOrFail();
        $this->assertStringNotContainsString(self::FAKE_TOKEN, json_encode($audit->changes));

        // Log processor redacts BotFather URL token patterns
        $processor = new RedactSensitiveDataProcessor;
        $record = new LogRecord(
            datetime: new \DateTimeImmutable,
            channel: 'test',
            level: Level::Warning,
            message: 'POST https://api.telegram.org/bot'.self::FAKE_TOKEN.'/sendMessage failed',
        );
        $scrubbed = $processor($record);
        $this->assertStringNotContainsString(self::FAKE_TOKEN, $scrubbed->message);
        $this->assertStringContainsString('bot[REDACTED]', $scrubbed->message);
    }

    public function test_visitor_and_activity_alerts_respect_cooldowns_and_ignore_bots(): void
    {
        Queue::fake();
        Cache::flush();
        $this->saveValidTelegramConfig();

        // Bot should be ignored
        $this->withHeaders(['User-Agent' => 'Googlebot/2.1 (+http://www.google.com/bot.html)'])
            ->get('/')
            ->assertOk();
        Queue::assertNotPushed(SendTelegramNotificationJob::class);

        // First real visit triggers New Website Visitor alert
        $this->withHeaders(['User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0'])
            ->get('/?utm_source=linkedin')
            ->assertOk();

        Queue::assertPushed(SendTelegramNotificationJob::class, 1);
        Queue::assertPushed(SendTelegramNotificationJob::class, fn ($job) => str_contains($job->htmlMessage, 'New Website Visitor') && str_contains($job->htmlMessage, 'LinkedIn'));

        // Repeat hit on homepage within cooldown does NOT double-ping
        $this->withHeaders(['User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0'])
            ->get('/')
            ->assertOk();
        Queue::assertPushed(SendTelegramNotificationJob::class, 1);

        // High-intent /audit view triggers Visitor Activity alert
        $this->withHeaders(['User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0'])
            ->get('/audit')
            ->assertOk();
        Queue::assertPushed(SendTelegramNotificationJob::class, 2);
        Queue::assertPushed(SendTelegramNotificationJob::class, fn ($job) => str_contains($job->htmlMessage, 'Opened Strategy Audit Form'));

        // Repeat /audit hit within activity cooldown does NOT spam
        $this->withHeaders(['User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0'])
            ->get('/audit')
            ->assertOk();
        Queue::assertPushed(SendTelegramNotificationJob::class, 2);
    }

    public function test_new_lead_and_admin_login_dispatch_telegram_alerts_without_duplicate_spam(): void
    {
        Mail::fake();
        Queue::fake();
        $this->saveValidTelegramConfig();

        $payload = [
            'full_name' => 'Sarah <script>x</script> Ahmed',
            'email' => 'sarah@example.co.uk',
            'company_name' => 'Northstar Ltd',
            'business_stage' => 'Growing SMB (Team 2–15)',
            'selected_disciplines' => ['Strategic Business Consultancy'],
            'budget_tier' => '£7,500 – £20,000',
            'timeline' => 'Within 30 days',
            'brief' => 'We need a complete brand, web platform, and paid acquisition roadmap.',
            'preferred_channel' => 'email',
            '_form_started_at' => (int) round(microtime(true) * 1000) - 5000,
        ];

        $this->post('/audit', $payload)->assertRedirect();
        // Duplicate submit within 5 minutes must NOT dispatch a second Telegram alert
        $this->post('/audit', $payload)->assertRedirect();

        Queue::assertPushed(SendTelegramNotificationJob::class, 1);
        Queue::assertPushed(SendTelegramNotificationJob::class, function (SendTelegramNotificationJob $job): bool {
            return str_contains($job->htmlMessage, 'New Strategy Audit Lead')
                && str_contains($job->htmlMessage, 'Northstar Ltd')
                && ! str_contains($job->htmlMessage, '<script>');
        });

        // Admin sign-in alert
        $this->post('/admin/login', [
            'email' => 'admin@ndc-agency.co.uk',
            'password' => 'NdcExecutive!2026',
        ])->assertRedirect(route('admin.dashboard'));

        Queue::assertPushed(SendTelegramNotificationJob::class, 2);
        Queue::assertPushed(SendTelegramNotificationJob::class, fn ($job) => str_contains($job->htmlMessage, 'Admin Panel Sign-In'));
    }

    public function test_test_endpoint_and_daily_report_command_call_telegram_api(): void
    {
        Http::fake([
            'https://api.telegram.org/*' => Http::response(['ok' => true, 'result' => ['message_id' => 42]], 200),
        ]);

        $this->saveValidTelegramConfig();

        $this->actingAs($this->superAdmin)
            ->post('/admin/settings/telegram/test')
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->get('/')->assertOk();

        $exitCode = Artisan::call('telegram:daily-report', ['--force' => true]);
        $this->assertSame(0, $exitCode);

        Http::assertSentCount(3);
        Http::assertSent(fn ($request) => str_contains((string) $request['text'], 'Telegram Reporting Connected'));
        Http::assertSent(fn ($request) => str_contains((string) $request['text'], 'New Website Visitor'));
        Http::assertSent(fn ($request) => str_contains((string) $request['text'], 'Activity Report (24h)'));
        Http::assertSent(function ($request): bool {
            return str_starts_with($request->url(), 'https://api.telegram.org/bot'.self::FAKE_TOKEN.'/sendMessage')
                && $request['chat_id'] === self::FAKE_CHAT_ID
                && $request['parse_mode'] === 'HTML';
        });
    }
}
