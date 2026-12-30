<?php

namespace Tests\Feature;

use App\Mail\ConsultationConfirmationClientMail;
use App\Mail\ConsultationReceivedAdminMail;
use App\Models\AuditLog;
use App\Models\CaseStudy;
use App\Models\ConsultationRequest;
use App\Models\Faq;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AgencyPlatformTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_public_routes_render_with_seo_json_ld_and_sitemap(): void
    {
        $routes = [
            '/' => 'Nasir Digital Consultancy',
            '/capabilities' => 'Capabilities',
            '/work' => 'Selected Work',
            '/work/integrated-b2b-rebrand-and-platform-blueprint' => 'Integrated B2B Rebrand',
            '/process' => 'Operating Process',
            '/about' => 'About NDC',
            '/audit' => 'Book a Strategy Audit',
            '/legal/privacy' => 'Privacy Policy',
            '/legal/terms' => 'Terms of Service',
            '/legal/sla' => 'Service Level Agreement',
        ];

        foreach ($routes as $path => $expectedTitle) {
            $response = $this->get($path);
            $response->assertOk();
            $response->assertSee('<meta property="og:title"', false);
            $response->assertSee('application/ld+json', false);
            $response->assertSee($expectedTitle, false);
            $response->assertHeader('X-Content-Type-Options', 'nosniff');
            $response->assertHeader('Permissions-Policy');
        }

        // FAQPage structured data on /about
        $this->get('/about')->assertSee('"@type":"FAQPage"', false);

        // Dynamic XML Sitemap
        $sitemap = $this->get('/sitemap.xml');
        $sitemap->assertOk();
        $sitemap->assertHeader('Content-Type', 'application/xml; charset=UTF-8');
        $sitemap->assertSee('/work/integrated-b2b-rebrand-and-platform-blueprint', false);

        // Branded 404 page
        $this->get('/non-existent-executive-page')
            ->assertNotFound()
            ->assertSee('Error 404', false);
    }

    public function test_strategy_audit_creates_lead_and_dispatches_admin_and_client_emails(): void
    {
        Mail::fake();

        $payload = [
            'full_name' => 'Eleanor Vance',
            'email' => 'eleanor@example-uk.co.uk',
            'company_name' => 'Northgate Commercial Ltd',
            'website_url' => 'northgate.co.uk',
            'whatsapp_phone' => '+44 7700 900123',
            'business_stage' => 'Established Business (Team 15–100)',
            'selected_disciplines' => [
                'Strategic Business Consultancy',
                'Web & Mobile App Engineering',
            ],
            'budget_tier' => '£7,500 – £20,000',
            'timeline' => 'Within 30 days',
            'brief' => 'We need a strategic digital audit followed by a modern Laravel platform and video series.',
            'preferred_channel' => 'email',
            'company_fax' => '',
        ];

        $response = $this->from('/audit')->post('/audit', $payload);

        $response->assertRedirect('/audit');
        $response->assertSessionHas('reference_code');

        $lead = ConsultationRequest::where('email', 'eleanor@example-uk.co.uk')->firstOrFail();
        $this->assertStringStartsWith('NDC-', $lead->reference_code);
        $this->assertSame('https://northgate.co.uk', $lead->website_url);

        Mail::assertQueued(ConsultationReceivedAdminMail::class, fn ($m) => $m->hasTo('info@ndc-agency.co.uk'));
        Mail::assertQueued(ConsultationConfirmationClientMail::class, fn ($m) => $m->hasTo('eleanor@example-uk.co.uk'));
    }

    public function test_malicious_urls_and_honeypot_spam_are_blocked(): void
    {
        // Honeypot block
        $this->from('/audit')->post('/audit', [
            'full_name' => 'Spam Bot',
            'email' => 'bot@spam.test',
            'company_name' => 'Spam Corp',
            'business_stage' => 'New Venture / Pre-Launch',
            'selected_disciplines' => ['Strategic Business Consultancy'],
            'budget_tier' => '£2,500 – £7,500',
            'timeline' => 'Within 30 days',
            'brief' => 'Buy cheap SEO backlinks and automated traffic right now!',
            'preferred_channel' => 'email',
            'company_fax' => 'filled-by-bot',
        ])->assertSessionHasErrors('company_fax');

        // javascript: scheme block on public website_url
        $this->from('/audit')->post('/audit', [
            'full_name' => 'XSS Probe',
            'email' => 'probe@test.co.uk',
            'company_name' => 'Probe Ltd',
            'website_url' => 'javascript:alert(1)',
            'business_stage' => 'New Venture / Pre-Launch',
            'selected_disciplines' => ['Strategic Business Consultancy'],
            'budget_tier' => '£2,500 – £7,500',
            'timeline' => 'Within 30 days',
            'brief' => 'Testing strict URL protocol validation against dangerous javascript schemes.',
            'preferred_channel' => 'email',
            'company_fax' => '',
        ])->assertSessionHasErrors('website_url');

        // javascript: scheme block on admin case study video_url
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $this->actingAs($admin)->post('/admin/work', [
            'title' => 'Bad Video Protocol',
            'client_sector' => 'Test Sector',
            'category' => 'video',
            'disciplines' => ['Video Production'],
            'summary' => 'Testing protocol rejection.',
            'challenge' => 'Challenge text.',
            'diagnosis' => 'Diagnosis text.',
            'execution' => 'Execution text.',
            'video_url' => 'javascript:alert(document.cookie)',
            'is_featured' => false,
            'is_published' => true,
            'sort_order' => 10,
        ])->assertSessionHasErrors('video_url');
    }

    public function test_guest_and_rbac_role_permissions_are_strictly_enforced(): void
    {
        $this->get('/admin')->assertRedirect('/admin/login');
        $this->get('/admin/leads')->assertRedirect('/admin/login');
        $this->get('/admin/activity')->assertRedirect('/admin/login');

        $editor = (new User)->forceFill([
            'name' => 'Creative Editor',
            'email' => 'editor@ndc-agency.co.uk',
            'password' => Hash::make('EditorPass123!'),
            'role' => User::ROLE_EDITOR,
            'is_active' => true,
        ]);
        $editor->save();

        $consultant = (new User)->forceFill([
            'name' => 'Senior Consultant',
            'email' => 'consultant@ndc-agency.co.uk',
            'password' => Hash::make('ConsultPass123!'),
            'role' => User::ROLE_CONSULTANT,
            'is_active' => true,
        ]);
        $consultant->save();

        $inactive = (new User)->forceFill([
            'name' => 'Deactivated Staff',
            'email' => 'inactive@ndc-agency.co.uk',
            'password' => Hash::make('InactivePass123!'),
            'role' => User::ROLE_SUPER_ADMIN,
            'is_active' => false,
        ]);
        $inactive->save();

        // Editor: allowed on content CMS, blocked on confidential leads/settings/activity
        $this->actingAs($editor)->get('/admin')->assertOk();
        $this->actingAs($editor)->get('/admin/work')->assertOk();
        $this->actingAs($editor)->get('/admin/faqs')->assertOk();
        $this->actingAs($editor)->get('/admin/leads')->assertForbidden();
        $this->actingAs($editor)->get('/admin/settings')->assertForbidden();
        $this->actingAs($editor)->get('/admin/activity')->assertForbidden();

        // Consultant: allowed on leads CRM, blocked on content CMS/settings/activity
        $this->actingAs($consultant)->get('/admin')->assertOk();
        $this->actingAs($consultant)->get('/admin/leads')->assertOk();
        $this->actingAs($consultant)->get('/admin/work')->assertForbidden();
        $this->actingAs($consultant)->get('/admin/settings')->assertForbidden();
        $this->actingAs($consultant)->get('/admin/activity')->assertForbidden();

        // Inactive user cannot log in
        $this->from('/admin/login')->post('/admin/login', [
            'email' => $inactive->email,
            'password' => 'InactivePass123!',
        ])->assertSessionHasErrors('email');
    }

    public function test_super_admin_full_lifecycle_soft_delete_csv_webp_upload_account_and_audit_logs(): void
    {
        Storage::fake('public');
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        $this->actingAs($admin)->get('/admin')->assertOk();
        $this->actingAs($admin)->get('/admin/activity')->assertOk();
        $this->actingAs($admin)->get('/admin/account')->assertOk();

        // Lead soft-delete, restore, and CSV export with formula sanitization
        $lead = ConsultationRequest::create([
            'reference_code' => ConsultationRequest::generateReferenceCode(),
            'full_name' => '=SUM(A1:A2)',
            'email' => 'arthur@pendelton.co.uk',
            'company_name' => 'Pendelton Advisory',
            'business_stage' => 'Growing SMB (Team 2–15)',
            'selected_disciplines' => ['Strategic Business Consultancy'],
            'budget_tier' => '£7,500 – £20,000',
            'timeline' => 'Within 30 days',
            'brief' => 'Looking for full digital overhaul and advisory partnership.',
            'preferred_channel' => 'call',
            'status' => 'new',
        ]);

        $this->actingAs($admin)->patch("/admin/leads/{$lead->id}", [
            'status' => 'qualified',
            'consultant_notes' => 'Scheduled diagnostic call for Tuesday.',
        ])->assertRedirect();

        $csv = $this->actingAs($admin)->get('/admin/leads/export');
        $csv->assertOk();
        $this->assertStringContainsString("'=SUM(A1:A2)", $csv->streamedContent());

        // Soft delete + restore
        $this->actingAs($admin)->delete("/admin/leads/{$lead->id}")->assertRedirect();
        $this->assertSoftDeleted('consultation_requests', ['id' => $lead->id]);

        $this->actingAs($admin)->post("/admin/leads/{$lead->id}/restore")->assertRedirect();
        $this->assertDatabaseHas('consultation_requests', ['id' => $lead->id, 'deleted_at' => null]);

        // Case Study CRUD with WebP thumbnail upload & custom metrics
        $upload = UploadedFile::fake()->image('brand-shot.jpg', 1800, 1200);
        $this->actingAs($admin)->post('/admin/work', [
            'title' => 'Test Manufacturing Portal',
            'client_sector' => 'UK Industrial',
            'category' => 'development',
            'disciplines' => ['Web Engineering'],
            'summary' => 'End-to-end portal blueprint.',
            'challenge' => 'Legacy order desk.',
            'diagnosis' => 'Manual re-entry bottlenecks.',
            'execution' => 'Delivered unified Laravel portal.',
            'metrics' => [
                ['label' => 'Order Velocity', 'value' => '2x Faster'],
            ],
            'thumbnail' => $upload,
            'is_featured' => false,
            'is_published' => true,
            'sort_order' => 99,
        ])->assertRedirect();

        $created = CaseStudy::where('title', 'Test Manufacturing Portal')->firstOrFail();
        $this->assertStringEndsWith('.webp', (string) $created->thumbnail_path);
        $this->assertSame('2x Faster', $created->metrics[0]['value']);

        $this->actingAs($admin)->delete("/admin/work/{$created->id}")->assertRedirect();
        $this->assertSoftDeleted('case_studies', ['id' => $created->id]);

        // FAQ create, update, delete
        $this->actingAs($admin)->post('/admin/faqs', [
            'category' => 'Testing',
            'question' => 'Do you sign NDAs before discovery?',
            'answer' => 'Yes, mutual NDAs are available on request.',
            'sort_order' => 20,
            'is_published' => true,
        ])->assertRedirect();

        $faq = Faq::where('question', 'Do you sign NDAs before discovery?')->firstOrFail();
        $this->actingAs($admin)->patch("/admin/faqs/{$faq->id}", [
            'category' => 'Compliance',
            'question' => 'Do you sign mutual NDAs before discovery?',
            'answer' => 'Yes, mutual NDAs are executed prior to discovery calls.',
            'sort_order' => 15,
            'is_published' => true,
        ])->assertRedirect();
        $this->assertDatabaseHas('faqs', ['id' => $faq->id, 'category' => 'Compliance']);
        $this->actingAs($admin)->delete("/admin/faqs/{$faq->id}")->assertRedirect();

        // Password rotation & seeder safety check (re-running seeder must NOT overwrite rotated password)
        $this->actingAs($admin)->patch('/admin/account/password', [
            'current_password' => 'NdcExecutive!2026',
            'password' => 'RotatedExec2027!',
            'password_confirmation' => 'RotatedExec2027!',
        ])->assertRedirect();

        $this->seed(DatabaseSeeder::class);
        $admin->refresh();
        $this->assertTrue(Hash::check('RotatedExec2027!', $admin->password));

        // Verify Audit Logs captured administrative trail
        $this->assertGreaterThanOrEqual(5, AuditLog::count());
    }
}
