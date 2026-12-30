<?php

namespace Tests\Feature;

use App\Mail\ConsultationConfirmationClientMail;
use App\Mail\ConsultationReceivedAdminMail;
use App\Models\CaseStudy;
use App\Models\ConsultationRequest;
use App\Models\SiteSetting;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SecurityAndReadinessTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_svg_and_corrupted_polyglot_image_uploads_are_rejected(): void
    {
        Storage::fake('public');
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        $basePayload = [
            'title' => 'Upload Security Test',
            'client_sector' => 'Security QA',
            'category' => 'graphics',
            'disciplines' => ['Brand Systems'],
            'summary' => 'Testing strict upload filtering.',
            'challenge' => 'SVG and polyglot threats.',
            'diagnosis' => 'Strict MIME + GD decode.',
            'execution' => 'Reject untrusted payloads.',
            'is_featured' => false,
            'is_published' => true,
            'sort_order' => 50,
        ];

        // 1. SVG XSS payload must be rejected
        $svgFile = UploadedFile::fake()->createWithContent(
            'xss.svg',
            '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>'
        );

        $this->actingAs($admin)
            ->post('/admin/work', [...$basePayload, 'thumbnail' => $svgFile])
            ->assertSessionHasErrors('thumbnail');

        // 2. Corrupted PHP payload disguised as .jpg must be rejected
        $fakeJpg = UploadedFile::fake()->createWithContent(
            'shell.jpg',
            '<?php system($_GET["c"]); ?>'
        );

        $this->actingAs($admin)
            ->post('/admin/work', [...$basePayload, 'thumbnail' => $fakeJpg])
            ->assertSessionHasErrors('thumbnail');

        $this->assertEmpty(Storage::disk('public')->allFiles('uploads/work'));
    }

    public function test_arbitrary_thumbnail_path_injection_is_blocked(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        $this->actingAs($admin)->post('/admin/work', [
            'title' => 'Path Injection Attempt',
            'client_sector' => 'Security QA',
            'category' => 'development',
            'disciplines' => ['Web Engineering'],
            'summary' => 'Testing path allowlist.',
            'challenge' => 'Arbitrary path input.',
            'diagnosis' => 'Enforce allowlist.',
            'execution' => 'Fallback safely.',
            'thumbnail_path' => 'https://evil.example/tracker.png',
            'is_featured' => false,
            'is_published' => true,
            'sort_order' => 60,
        ])->assertRedirect();

        $created = CaseStudy::where('title', 'Path Injection Attempt')->firstOrFail();
        $this->assertSame('/images/ndc/work-brand-system.webp', $created->thumbnail_path);
    }

    public function test_settings_reject_non_http_schemes_and_allow_clearing_optional_urls(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $validSettings = SiteSetting::defaults();

        // Reject ftp:// scheme
        $this->actingAs($admin)->patch('/admin/settings', [
            'settings' => [
                ...$validSettings,
                'whatsapp_link' => 'ftp://invalid.example.com',
            ],
        ])->assertSessionHasErrors('settings.whatsapp_link');

        // Clearing optional youtube_url must stay empty (not revert to default)
        $this->actingAs($admin)->patch('/admin/settings', [
            'settings' => [
                ...$validSettings,
                'youtube_url' => '',
                'showreel_url' => '',
            ],
        ])->assertRedirect();

        $cached = SiteSetting::getAllCached();
        $this->assertSame('', $cached['youtube_url']);
        $this->assertSame('', $cached['showreel_url']);
    }

    public function test_csv_export_neutralizes_whitespace_and_tab_formula_injection_and_disables_caching(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        ConsultationRequest::create([
            'reference_code' => 'NDC-2026-CSV1',
            'full_name' => ' =HYPERLINK("https://evil.test","Click")',
            'email' => 'csv@test.co.uk',
            'company_name' => "\t+CMD|' /C calc'!A0",
            'business_stage' => 'Growing SMB (Team 2–15)',
            'selected_disciplines' => ['Strategic Business Consultancy'],
            'budget_tier' => '£2,500 – £7,500',
            'timeline' => 'Within 30 days',
            'brief' => 'Testing hardened OWASP CSV formula injection protection.',
            'preferred_channel' => 'email',
            'status' => 'new',
        ]);

        $response = $this->actingAs($admin)->get('/admin/leads/export');
        $response->assertOk();
        $this->assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'));

        $body = $response->streamedContent();
        $this->assertStringContainsString("'\t+CMD", $body);
        $this->assertStringContainsString("' =HYPERLINK", $body);
    }

    public function test_duplicate_consultation_submission_is_idempotent(): void
    {
        Mail::fake();

        $payload = [
            'full_name' => 'Marcus Sterling',
            'email' => 'marcus@sterling-uk.co.uk',
            'company_name' => 'Sterling Group Ltd',
            'website_url' => 'sterling-uk.co.uk',
            'business_stage' => 'Established Business (Team 15–100)',
            'selected_disciplines' => ['Strategic Business Consultancy'],
            'budget_tier' => '£7,500 – £20,000',
            'timeline' => 'Immediate (Next 2 weeks)',
            'brief' => 'We want to consolidate three vendor teams into one executive consultancy partner.',
            'preferred_channel' => 'email',
            'company_fax' => '',
        ];

        $first = $this->from('/audit')->post('/audit', $payload);
        $firstRef = $first->getSession()->get('reference_code');

        $second = $this->from('/audit')->post('/audit', $payload);
        $secondRef = $second->getSession()->get('reference_code');

        $this->assertSame($firstRef, $secondRef);
        $this->assertSame(1, ConsultationRequest::where('email', 'marcus@sterling-uk.co.uk')->count());
        Mail::assertQueued(ConsultationReceivedAdminMail::class, 1);
        Mail::assertQueued(ConsultationConfirmationClientMail::class, 1);
    }

    public function test_admin_headers_prevent_caching_and_password_change_rotates_tokens(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $admin->forceFill(['remember_token' => 'initial-token-value'])->save();

        $resp = $this->actingAs($admin)->get('/admin/leads');
        $resp->assertOk();
        $this->assertStringContainsString('no-store', (string) $resp->headers->get('Cache-Control'));
        $this->assertStringContainsString("form-action 'self'", (string) $resp->headers->get('Content-Security-Policy'));

        $oldSessionId = session()->getId();

        $this->actingAs($admin)->patch('/admin/account/password', [
            'current_password' => 'NdcExecutive!2026',
            'password' => 'NewUltraSecure2027!',
            'password_confirmation' => 'NewUltraSecure2027!',
        ])->assertRedirect();

        $admin->refresh();
        $this->assertNotSame('initial-token-value', $admin->remember_token);
        $this->assertNotSame($oldSessionId, session()->getId());
    }

    public function test_login_rate_limiting_and_non_enumerating_inactive_account_error(): void
    {
        $inactive = (new User)->forceFill([
            'name' => 'Suspended Staff',
            'email' => 'suspended@ndc-agency.co.uk',
            'password' => Hash::make('ValidPass123!'),
            'role' => User::ROLE_CONSULTANT,
            'is_active' => false,
        ]);
        $inactive->save();

        // Inactive account returns identical generic credential message (no password enumeration)
        $inactiveResp = $this->from('/admin/login')->post('/admin/login', [
            'email' => $inactive->email,
            'password' => 'ValidPass123!',
        ]);
        $inactiveResp->assertSessionHasErrors([
            'email' => 'The provided credentials do not match our records.',
        ]);

        // 5 consecutive failures trigger lockout on 6th
        for ($i = 0; $i < 5; $i++) {
            $this->from('/admin/login')->post('/admin/login', [
                'email' => 'brute@ndc-agency.co.uk',
                'password' => 'WrongPassword123',
            ]);
        }

        $locked = $this->from('/admin/login')->post('/admin/login', [
            'email' => 'brute@ndc-agency.co.uk',
            'password' => 'WrongPassword123',
        ]);
        $locked->assertSessionHasErrors('email');
        $this->assertStringContainsString('Too many login attempts', session('errors')->first('email'));
    }

    public function test_robots_absolute_sitemap_case_study_og_jpg_twin_and_restore(): void
    {
        $robots = $this->get('/robots.txt');
        $robots->assertOk();
        $robots->assertSee('Disallow: /admin', false);
        $robots->assertSee('Sitemap: http://localhost/sitemap.xml', false);

        // Case study detail page uses .jpg twin in og:image for broad social scraper compatibility
        $this->get('/work/integrated-b2b-rebrand-and-platform-blueprint')
            ->assertOk()
            ->assertSee('work-brand-system.jpg', false);

        // Case study archive + restore flow
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $cs = CaseStudy::firstOrFail();
        $this->actingAs($admin)->delete("/admin/work/{$cs->id}")->assertRedirect();
        $this->assertSoftDeleted('case_studies', ['id' => $cs->id]);

        $this->actingAs($admin)->post("/admin/work/{$cs->id}/restore")->assertRedirect();
        $this->assertDatabaseHas('case_studies', ['id' => $cs->id, 'deleted_at' => null]);
    }
}
