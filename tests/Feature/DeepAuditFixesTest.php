<?php

namespace Tests\Feature;

use App\Logging\RedactSensitiveDataProcessor;
use App\Models\AuditLog;
use App\Models\Client;
use App\Models\ConsultationRequest;
use App\Models\PageView;
use App\Models\Post;
use App\Models\Proposal;
use App\Models\SiteSetting;
use App\Models\User;
use App\Notifications\AdminResetPasswordNotification;
use App\Services\ImageOptimizer;
use App\Services\PublicContentCache;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Monolog\Level;
use Monolog\LogRecord;
use Tests\TestCase;

class DeepAuditFixesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_array_query_and_input_params_never_throw_500(): void
    {
        $this->get('/insights?search[]=test&category[]=a&tag[]=b')->assertOk();
        $this->get('/work?category[]=video')->assertOk();
        $this->get('/audit?discipline[]=x&model[]=y')->assertOk();
        $this->get('/admin/reset-password/sample-token?email[]=bad')->assertOk();

        $this->post('/audit', ['email' => ['a@b.com']])->assertStatus(302);
        $this->post('/admin/forgot-password', ['email' => ['a@b.com']])->assertStatus(302);

        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $this->actingAs($admin)->get('/admin/leads?search[]=x&status[]=new')->assertOk();
        $this->actingAs($admin)->get('/admin/clients?search[]=x&status[]=active')->assertOk();
        $this->actingAs($admin)->get('/admin/proposals?search[]=x&status[]=draft&client_id[]=1')->assertOk();
        $this->actingAs($admin)->get('/admin/insights?search[]=x&status[]=draft')->assertOk();
        $this->actingAs($admin)->get('/admin/users?search[]=x&role[]=editor&status[]=active')->assertOk();
        $this->actingAs($admin)->get('/admin/analytics?range[]=30d&from[]=bad&to[]=bad')->assertOk();
    }

    public function test_json_ld_escapes_script_breakout_and_csp_allows_external_media(): void
    {
        SiteSetting::where('key', 'company_name')->update([
            'value' => 'Test Corp </script><script>alert(1)</script>',
        ]);
        PublicContentCache::forgetSettings();

        $response = $this->get('/');
        $response->assertOk();
        $content = $response->getContent();
        $this->assertStringNotContainsString('</script><script>alert(1)</script>', $content);
        $this->assertStringContainsString('\u003C/script\u003E', $content);

        $csp = (string) $response->headers->get('Content-Security-Policy');
        $this->assertStringContainsString("media-src 'self' blob: https:", $csp);
        $this->assertStringContainsString('https://www.youtube-nocookie.com', $csp);
    }

    public function test_prefetch_requests_do_not_pollute_analytics_and_auth_responses_skip_compression(): void
    {
        $this->get('/', ['Purpose' => 'prefetch'])->assertOk();
        $this->get('/about', ['X-Purpose' => 'prefetch'])->assertOk();
        $this->assertSame(0, PageView::count());

        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $authResp = $this->actingAs($admin)->get('/admin', ['Accept-Encoding' => 'br, gzip']);
        $authResp->assertOk();
        $this->assertFalse($authResp->headers->has('Content-Encoding'));
    }

    public function test_reset_token_is_encrypted_in_queue_payload_and_redacted_in_logs(): void
    {
        $secretToken = 'PlainResetTokenXYZ123456';
        $notification = new AdminResetPasswordNotification($secretToken);
        $serialized = serialize($notification);
        $this->assertStringNotContainsString($secretToken, $serialized);

        $processor = new RedactSensitiveDataProcessor;
        $record = new LogRecord(
            datetime: new \DateTimeImmutable,
            channel: 'errors',
            level: Level::Error,
            message: "Error on /admin/reset-password/{$secretToken} with Basic dXNlcjpwYXNz",
            context: ['path' => "/admin/reset-password/{$secretToken}"],
        );

        $clean = $processor($record);
        $this->assertStringNotContainsString($secretToken, $clean->message);
        $this->assertStringNotContainsString($secretToken, $clean->context['path']);
        $this->assertStringNotContainsString('dXNlcjpwYXNz', $clean->message);
    }

    public function test_proposal_readonly_role_gets_403_on_sent_proposal_and_soft_deleted_client_rejected(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $finance = (new User)->forceFill([
            'name' => 'Finance Audit',
            'email' => 'finance-audit@ndc-agency.co.uk',
            'password' => Hash::make('FinancePass2027!'),
            'role' => User::ROLE_FINANCE,
            'is_active' => true,
        ]);
        $finance->save();

        $client = Client::create([
            'client_code' => 'NDC-CL-0200',
            'company_name' => 'Audit Client Ltd',
            'primary_email' => 'audit@client.co.uk',
            'country_code' => 'GB',
            'currency' => 'GBP',
            'status' => Client::STATUS_ACTIVE,
        ]);

        $proposal = Proposal::create([
            'proposal_number' => 'PROP-2026-0200',
            'version' => 1,
            'client_id' => $client->id,
            'created_by' => $admin->id,
            'title' => 'Locked Sent Proposal',
            'currency' => 'GBP',
            'subtotal_minor' => 100000,
            'total_minor' => 100000,
            'status' => Proposal::STATUS_SENT,
            'sent_at' => now(),
        ]);

        $this->actingAs($finance)
            ->patch("/admin/proposals/{$proposal->id}", [
                'title' => 'Blocked',
                'currency' => 'GBP',
                'items' => [['title' => 'Item', 'quantity' => 1, 'unit_price' => 10]],
            ])
            ->assertForbidden();

        $this->actingAs($finance)
            ->post("/admin/proposals/{$proposal->id}/send")
            ->assertForbidden();

        $client->delete();

        $this->actingAs($admin)
            ->post('/admin/proposals', [
                'client_id' => $client->id,
                'title' => 'For Deleted Client',
                'currency' => 'GBP',
                'items' => [['title' => 'Item', 'quantity' => 1, 'unit_price' => 10]],
            ])
            ->assertSessionHasErrors('client_id');
    }

    public function test_convert_lead_handles_archived_client_and_user_reset_revokes_tokens(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        $lead = ConsultationRequest::create([
            'reference_code' => 'NDC-2026-ARCH',
            'full_name' => 'Archive Lead',
            'email' => 'archive-lead@test.co.uk',
            'company_name' => 'Archive Corp',
            'business_stage' => 'Growing SMB (Team 2–15)',
            'selected_disciplines' => ['Strategic Business Consultancy'],
            'budget_tier' => '£2,500 – £7,500',
            'timeline' => 'Within 30 days',
            'brief' => 'Testing conversion when previously linked client has been archived.',
            'preferred_channel' => 'email',
            'status' => 'new',
        ]);

        $this->actingAs($admin)->post("/admin/leads/{$lead->id}/convert")->assertRedirect();
        $client = Client::where('source_consultation_id', $lead->id)->firstOrFail();
        $client->delete();

        $this->actingAs($admin)
            ->post("/admin/leads/{$lead->id}/convert")
            ->assertRedirect(route('admin.clients.index', ['trashed' => 1]));

        $staff = (new User)->forceFill([
            'name' => 'Reset Target',
            'email' => 'reset-target@ndc-agency.co.uk',
            'password' => Hash::make('OldStaffPass2027!'),
            'role' => User::ROLE_EDITOR,
            'is_active' => true,
        ]);
        $staff->save();

        DB::table('password_reset_tokens')->insert([
            'email' => $staff->email,
            'token' => Hash::make('stale-token'),
            'created_at' => now(),
        ]);

        $this->actingAs($admin)->patch("/admin/users/{$staff->id}/password", [
            'password' => 'NewStaffPass2027!',
            'password_confirmation' => 'NewStaffPass2027!',
        ])->assertRedirect();

        $this->assertSame(0, DB::table('password_reset_tokens')->where('email', $staff->email)->count());
    }

    public function test_seeder_preserves_existing_cms_values_and_reading_time_supports_unicode(): void
    {
        SiteSetting::where('key', 'availability_label')->update(['value' => 'Custom Live Availability']);
        $this->seed(DatabaseSeeder::class);
        $this->assertSame('Custom Live Availability', SiteSetting::where('key', 'availability_label')->value('value'));

        $bengaliText = implode(' ', array_fill(0, 450, 'বাংলা'));
        $this->assertSame(3, Post::calculateReadingTime($bengaliText));
    }

    public function test_ops_maintain_prunes_old_records_and_expires_overdue_proposals(): void
    {
        $oldView = PageView::create([
            'path' => '/',
            'resource_type' => 'home',
            'lead_source' => 'Direct',
            'visitor_hash' => str_repeat('a', 64),
            'viewed_on' => now()->subDays(200)->toDateString(),
            'created_at' => now()->subDays(200),
        ]);

        $oldLog = AuditLog::create([
            'action' => 'old.event',
            'created_at' => now()->subDays(400),
        ]);

        $client = Client::create([
            'client_code' => 'NDC-CL-0300',
            'company_name' => 'Expiry Client',
            'primary_email' => 'expiry@client.co.uk',
            'country_code' => 'GB',
            'currency' => 'GBP',
            'status' => Client::STATUS_ACTIVE,
        ]);

        $proposal = Proposal::create([
            'proposal_number' => 'PROP-2026-0300',
            'version' => 1,
            'client_id' => $client->id,
            'title' => 'Overdue Proposal',
            'currency' => 'GBP',
            'total_minor' => 50000,
            'status' => Proposal::STATUS_SENT,
            'valid_until' => now()->subDays(5)->toDateString(),
        ]);

        $exitCode = Artisan::call('ops:maintain');
        $this->assertSame(0, $exitCode);

        $this->assertDatabaseMissing('page_views', ['id' => $oldView->id]);
        $this->assertDatabaseMissing('audit_logs', ['id' => $oldLog->id]);
        $this->assertSame(Proposal::STATUS_EXPIRED, $proposal->fresh()->status);
    }

    public function test_image_optimizer_uses_custom_error_key_and_rejects_corrupt_upload(): void
    {
        Storage::fake('public');
        $bad = UploadedFile::fake()->createWithContent('bad.png', 'not-an-image');

        try {
            ImageOptimizer::storeOptimized($bad, 'uploads/testimonials', 480, 84, errorKey: 'avatar');
            $this->fail('Expected ValidationException');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('avatar', $e->errors());
        }
    }

    public function test_deactivated_user_receives_403_json_instead_of_redirect(): void
    {
        $inactive = (new User)->forceFill([
            'name' => 'Inactive Staff',
            'email' => 'inactive-json@ndc-agency.co.uk',
            'password' => Hash::make('StaffPass2027!'),
            'role' => User::ROLE_CONSULTANT,
            'is_active' => false,
        ]);
        $inactive->save();

        $this->actingAs($inactive)
            ->getJson('/admin/leads')
            ->assertStatus(403)
            ->assertJsonPath('message', 'This account has been deactivated.');
    }

    public function test_file_session_is_revoked_when_password_hash_changes(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        $this->actingAs($admin)
            ->withSession([
                'ndc_auth_uid' => $admin->id,
                'ndc_auth_pwhash' => hash('sha256', 'stale-old-password-hash'),
            ])
            ->get('/admin/leads')
            ->assertRedirect(route('admin.login'));

        $this->assertGuest();

        $this->actingAs($admin)
            ->withSession([
                'ndc_auth_uid' => $admin->id,
                'ndc_auth_pwhash' => hash('sha256', 'stale-old-password-hash'),
            ])
            ->getJson('/admin/leads')
            ->assertStatus(401);
    }

    public function test_strict_nonce_csp_has_no_unsafe_inline_scripts_and_matches_rendered_nonce(): void
    {
        $response = $this->get('/');
        $response->assertOk();

        $csp = (string) $response->headers->get('Content-Security-Policy');
        $this->assertMatchesRegularExpression("/script-src 'self' 'nonce-([A-Za-z0-9+\/=]+)'/", $csp);
        preg_match('/script-src ([^;]+)/', $csp, $scriptMatch);
        $this->assertNotEmpty($scriptMatch[1] ?? '');
        $this->assertStringNotContainsString("'unsafe-inline'", $scriptMatch[1]);

        preg_match("/'nonce-([A-Za-z0-9+\/=]+)'/", $scriptMatch[1], $nonceMatch);
        $nonce = $nonceMatch[1] ?? '';
        $this->assertNotSame('', $nonce);

        $html = $response->getContent();
        $this->assertStringContainsString("nonce=\"{$nonce}\"", $html);
        $this->assertStringNotContainsString('onload=', $html);

        // Print view also uses nonce-based script without inline onclick handler
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $client = Client::create([
            'client_code' => 'NDC-CL-0400',
            'company_name' => 'CSP Client',
            'primary_email' => 'csp@client.co.uk',
            'country_code' => 'GB',
            'currency' => 'GBP',
            'status' => Client::STATUS_ACTIVE,
        ]);
        $proposal = Proposal::create([
            'proposal_number' => 'PROP-2026-0400',
            'version' => 1,
            'client_id' => $client->id,
            'title' => 'CSP Print Check',
            'currency' => 'GBP',
            'total_minor' => 10000,
            'status' => Proposal::STATUS_DRAFT,
        ]);

        $printResp = $this->actingAs($admin)->get("/admin/proposals/{$proposal->id}/print");
        $printResp->assertOk();
        $printCsp = (string) $printResp->headers->get('Content-Security-Policy');
        preg_match("/'nonce-([A-Za-z0-9+\/=]+)'/", $printCsp, $printNonceMatch);
        $printNonce = $printNonceMatch[1] ?? '';
        $this->assertNotSame('', $printNonce);
        $this->assertStringContainsString("nonce=\"{$printNonce}\"", $printResp->getContent());
        $this->assertStringNotContainsString('onclick=', $printResp->getContent());
    }

    public function test_system_health_admin_page_enforces_super_admin_rbac(): void
    {
        $this->get('/admin/health')->assertRedirect('/admin/login');

        $editor = (new User)->forceFill([
            'name' => 'Health Editor',
            'email' => 'health-editor@ndc-agency.co.uk',
            'password' => Hash::make('EditorPass2027!'),
            'role' => User::ROLE_EDITOR,
            'is_active' => true,
        ]);
        $editor->save();
        $this->actingAs($editor)->get('/admin/health')->assertForbidden();

        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $this->actingAs($admin)
            ->get('/admin/health')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/SystemHealth')
                ->has('report.checks')
                ->has('report.queue')
                ->has('report.runtime')
            );
    }
}
