<?php

namespace Tests\Feature;

use App\Models\ConsultationRequest;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class RateLimitingAndAbuseTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        RateLimiter::clear('pub-search:127.0.0.1');
        RateLimiter::clear('audit-ip-min:127.0.0.1');
        RateLimiter::clear('audit-ip-hr:127.0.0.1');
    }

    public function test_public_search_rate_limit_blocks_excessive_bursts_and_logs_monitoring_event(): void
    {
        Log::spy();

        for ($i = 0; $i < 60; $i++) {
            $this->get('/insights?search=strategy')->assertOk();
        }

        $blocked = $this->getJson('/insights?search=strategy');
        $blocked->assertStatus(429)
            ->assertHeader('Retry-After')
            ->assertJsonStructure(['message', 'retry_after']);

        Log::shouldHaveReceived('warning')
            ->withArgs(fn (string $msg, array $ctx) => $msg === 'abuse.rate_limited' && ($ctx['limiter'] ?? null) === 'public-search')
            ->atLeast()
            ->once();
    }

    public function test_audit_form_blocks_link_spam_oversized_arrays_and_fast_bots_without_blocking_normal_users(): void
    {
        Mail::fake();

        $basePayload = [
            'full_name' => 'Alex Turner',
            'email' => 'alex@turner-uk.co.uk',
            'company_name' => 'Turner Ventures',
            'business_stage' => 'Established SME',
            'selected_disciplines' => ['Strategic Business Consultancy'],
            'budget_tier' => '£7,500 – £20,000',
            'timeline' => 'Within 30 days',
            'brief' => 'Legitimate consultation request summarizing growth priorities and platform goals.',
            'preferred_channel' => 'email',
            'company_fax' => '',
        ];

        // Link-spam brief (> 5 URLs) blocked
        $this->from('/audit')->post('/audit', [
            ...$basePayload,
            'brief' => 'Check https://a.test https://b.test https://c.test https://d.test https://e.test https://f.test',
        ])->assertSessionHasErrors('brief');

        // Oversized selected_disciplines array blocked
        $this->from('/audit')->post('/audit', [
            ...$basePayload,
            'selected_disciplines' => array_fill(0, 11, 'Discipline'),
        ])->assertSessionHasErrors('selected_disciplines');

        // Fast automated submit (< 2 seconds elapsed) blocked
        $this->from('/audit')->post('/audit', [
            ...$basePayload,
            '_form_started_at' => (int) round(microtime(true) * 1000) - 250,
        ])->assertSessionHasErrors('_form_started_at');

        // Normal submission omitting _form_started_at (backward-compatible) succeeds
        $this->from('/audit')->post('/audit', $basePayload)
            ->assertRedirect()
            ->assertSessionHas('reference_code');
    }

    public function test_audit_submit_per_ip_burst_limit_and_optional_turnstile_verification(): void
    {
        Mail::fake();

        config([
            'services.turnstile.site_key' => 'test-site-key',
            'services.turnstile.secret_key' => 'test-secret-key',
        ]);

        Http::fake([
            'https://challenges.cloudflare.com/turnstile/v0/siteverify' => Http::response(['success' => false], 200),
        ]);

        $payload = [
            'full_name' => 'Samira Patel',
            'email' => 'samira@patel.co.uk',
            'company_name' => 'Patel Group',
            'business_stage' => 'Established SME',
            'selected_disciplines' => ['Strategic Business Consultancy'],
            'budget_tier' => '£7,500 – £20,000',
            'timeline' => 'Within 30 days',
            'brief' => 'Interested in unified consultancy, brand identity, and engineering delivery.',
            'preferred_channel' => 'email',
            'company_fax' => '',
            'cf_turnstile_response' => 'bad-token',
        ];

        $this->from('/audit')->post('/audit', $payload)
            ->assertSessionHasErrors('cf_turnstile_response');

        // Disable Turnstile again and verify 8/min per-IP burst limiter fires on 9th request from fresh IP
        config([
            'services.turnstile.site_key' => null,
            'services.turnstile.secret_key' => null,
        ]);

        for ($i = 0; $i < 8; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.55'])->post('/audit', [
                ...$payload,
                'email' => "user{$i}@patel.co.uk",
                'brief' => "Unique valid consultation request number {$i} describing our priorities.",
                'cf_turnstile_response' => '',
            ])->assertRedirect();
        }

        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.55'])->postJson('/audit', [
            ...$payload,
            'email' => 'user99@patel.co.uk',
            'brief' => 'Ninth submission within one minute should be rate limited cleanly.',
            'cf_turnstile_response' => '',
        ])->assertStatus(429)->assertHeader('Retry-After');
    }

    public function test_role_based_admin_limits_sensitive_export_limit_and_search_clamping_wildcard_escape(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $editor = (new User)->forceFill([
            'name' => 'Editor User',
            'email' => 'rl-editor@ndc-agency.co.uk',
            'password' => Hash::make('EditorPass2027!'),
            'role' => User::ROLE_EDITOR,
            'is_active' => true,
        ]);
        $editor->save();

        // Search clamping (200 chars -> 120 chars) + SQL wildcard % escaping on Leads & Users
        ConsultationRequest::create([
            'reference_code' => 'NDC-2026-WLD1',
            'full_name' => 'Real Lead',
            'email' => 'real@lead.co.uk',
            'company_name' => 'Literal Company',
            'business_stage' => 'Established SME',
            'selected_disciplines' => ['Strategic Business Consultancy'],
            'budget_tier' => '£7,500 – £20,000',
            'timeline' => 'Within 30 days',
            'brief' => 'Testing SQL wildcard escaping so percent does not match everything.',
            'preferred_channel' => 'email',
            'status' => 'new',
        ]);

        $longQuery = str_repeat('a', 200);
        $this->actingAs($admin)->get('/insights?search='.$longQuery)->assertOk();
        $this->actingAs($admin)->get('/admin/leads?search=%25')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('filters.search', '%')
                ->has('leads.data', 0)
            );
        $this->actingAs($admin)->get('/admin/users?search=%25')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('filters.search', '%')
                ->has('users.data', 0)
            );

        // Verify role-differentiated limits on admin-general headers
        $adminResp = $this->actingAs($admin)->get('/admin/leads');
        $adminResp->assertOk()->assertHeader('X-RateLimit-Limit', '240');

        $editorResp = $this->actingAs($editor)->get('/admin/faqs');
        $editorResp->assertOk()->assertHeader('X-RateLimit-Limit', '150');

        // Sensitive export endpoint is capped at 15/min
        RateLimiter::clear('admin-sens-u:'.$admin->id);
        for ($i = 0; $i < 15; $i++) {
            $this->actingAs($admin)->get('/admin/leads/export')->assertOk();
        }
        $this->actingAs($admin)->getJson('/admin/leads/export')->assertStatus(429);
    }
}
