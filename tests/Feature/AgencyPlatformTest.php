<?php

namespace Tests\Feature;

use App\Models\CaseStudy;
use App\Models\ConsultationRequest;
use App\Models\Faq;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AgencyPlatformTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_public_routes_render_successfully_with_server_seo(): void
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
            $response->assertSee($expectedTitle, false);
        }
    }

    public function test_strategy_audit_submission_creates_lead_and_reference_code(): void
    {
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
        $this->assertDatabaseHas('consultation_requests', [
            'email' => 'eleanor@example-uk.co.uk',
            'company_name' => 'Northgate Commercial Ltd',
            'website_url' => 'https://northgate.co.uk',
            'status' => 'new',
        ]);

        $lead = ConsultationRequest::where('email', 'eleanor@example-uk.co.uk')->firstOrFail();
        $this->assertStringStartsWith('NDC-', $lead->reference_code);
    }

    public function test_honeypot_blocks_spam_submissions(): void
    {
        $response = $this->from('/audit')->post('/audit', [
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
        ]);

        $response->assertSessionHasErrors('company_fax');
        $this->assertDatabaseMissing('consultation_requests', [
            'email' => 'bot@spam.test',
        ]);
    }

    public function test_guest_cannot_access_admin_routes(): void
    {
        $this->get('/admin')->assertRedirect('/admin/login');
        $this->get('/admin/leads')->assertRedirect('/admin/login');
        $this->get('/admin/work')->assertRedirect('/admin/login');
        $this->get('/admin/capabilities')->assertRedirect('/admin/login');
        $this->get('/admin/faqs')->assertRedirect('/admin/login');
        $this->get('/admin/settings')->assertRedirect('/admin/login');
    }

    public function test_authenticated_admin_can_manage_leads_work_faqs_and_settings(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        $this->actingAs($admin)->get('/admin')->assertOk();

        // Lead lifecycle
        $lead = ConsultationRequest::create([
            'reference_code' => ConsultationRequest::generateReferenceCode(),
            'full_name' => 'Arthur Pendelton',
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

        $this->actingAs($admin)
            ->patch("/admin/leads/{$lead->id}", [
                'status' => 'qualified',
                'consultant_notes' => 'Scheduled diagnostic call for Tuesday.',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('consultation_requests', [
            'id' => $lead->id,
            'status' => 'qualified',
            'consultant_notes' => 'Scheduled diagnostic call for Tuesday.',
        ]);

        // Case Study CRUD
        $this->actingAs($admin)->post('/admin/work', [
            'title' => 'Test Manufacturing Portal',
            'client_sector' => 'UK Industrial',
            'category' => 'development',
            'disciplines' => ['Web Engineering'],
            'summary' => 'End-to-end portal blueprint.',
            'challenge' => 'Legacy order desk.',
            'diagnosis' => 'Manual re-entry bottlenecks.',
            'execution' => 'Delivered unified Laravel portal.',
            'is_featured' => false,
            'is_published' => true,
            'sort_order' => 99,
        ])->assertRedirect();

        $created = CaseStudy::where('title', 'Test Manufacturing Portal')->firstOrFail();
        $this->get('/work')->assertSee('Test Manufacturing Portal', false);

        $this->actingAs($admin)->delete("/admin/work/{$created->id}")->assertRedirect();
        $this->assertDatabaseMissing('case_studies', ['id' => $created->id]);

        // FAQ CRUD
        $this->actingAs($admin)->post('/admin/faqs', [
            'category' => 'Testing',
            'question' => 'Do you sign NDAs before discovery?',
            'answer' => 'Yes, mutual NDAs are available on request.',
            'sort_order' => 20,
            'is_published' => true,
        ])->assertRedirect();

        $faq = Faq::where('question', 'Do you sign NDAs before discovery?')->firstOrFail();
        $this->actingAs($admin)->delete("/admin/faqs/{$faq->id}")->assertRedirect();

        // Site Settings Update
        $this->actingAs($admin)->patch('/admin/settings', [
            'settings' => [
                'company_name' => 'NASIR DIGITAL CONSULTANCY LIMITED',
                'short_name' => 'Nasir Digital Consultancy',
                'company_number' => '15349586',
                'registration_jurisdiction' => 'Registered in England & Wales',
                'office_address' => '22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom',
                'contact_email' => 'info@ndc-agency.co.uk',
                'whatsapp_number' => '+44 7449 728800',
                'whatsapp_link' => 'https://wa.me/447449728800',
                'business_hours' => 'Monday – Saturday, 9:00 AM – 8:00 PM GMT',
                'youtube_url' => 'https://www.youtube.com/@Nasdigitalgrowth',
                'availability_label' => 'Booking Q2 2027 Cohorts',
                'showreel_url' => 'https://www.youtube.com/@Nasdigitalgrowth',
            ],
        ])->assertRedirect();

        $this->assertDatabaseHas('site_settings', [
            'key' => 'availability_label',
            'value' => 'Booking Q2 2027 Cohorts',
        ]);
    }
}
