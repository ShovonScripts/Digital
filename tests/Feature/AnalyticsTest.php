<?php

namespace Tests\Feature;

use App\Models\ConsultationRequest;
use App\Models\PageView;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AnalyticsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_first_party_page_views_ignore_bots_and_admin_and_capture_lead_attribution(): void
    {
        Mail::fake();

        // 1. Public visitor lands from UTM LinkedIn campaign on a case study, then opens /audit and submits
        $this->get('/work/integrated-b2b-rebrand-and-platform-blueprint?utm_source=linkedin')
            ->assertOk();

        $this->get('/audit')->assertOk();

        // Bot crawl must NOT create a PageView row
        $this->withHeaders(['User-Agent' => 'Googlebot/2.1 (+http://www.google.com/bot.html)'])
            ->get('/work/commercial-showreel-and-ad-creative-engine')
            ->assertOk();

        // Submit Strategy Audit in same session -> captures LinkedIn attribution + landing path
        $this->post('/audit', [
            'full_name' => 'Claire Thornton',
            'email' => 'claire@thornton-group.co.uk',
            'company_name' => 'Thornton Commercial Group',
            'website_url' => 'https://thornton-group.co.uk',
            'whatsapp_phone' => '+44 7700 900112',
            'business_stage' => 'Established SME',
            'selected_disciplines' => ['strategic-consultancy', 'web-app-engineering'],
            'budget_tier' => '£10,000 – £25,000',
            'timeline' => 'Within 30 days',
            'brief' => 'Need a unified executive rebrand, custom Laravel portal, and full-funnel demand capture.',
            'preferred_channel' => 'email',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $lead = ConsultationRequest::where('email', 'claire@thornton-group.co.uk')->firstOrFail();
        $this->assertSame('LinkedIn', $lead->lead_source);
        $this->assertSame('/work/integrated-b2b-rebrand-and-platform-blueprint', $lead->landing_path);

        // Update lead status to qualified to verify real conversion math
        $lead->update(['status' => 'qualified']);

        // Exactly 2 human views recorded (case study + /audit); Googlebot ignored
        $this->assertSame(2, PageView::count());
        $this->assertDatabaseHas('page_views', [
            'resource_type' => 'case_study',
            'resource_slug' => 'integrated-b2b-rebrand-and-platform-blueprint',
            'lead_source' => 'LinkedIn',
        ]);
        $this->assertDatabaseMissing('page_views', [
            'resource_slug' => 'commercial-showreel-and-ad-creative-engine',
        ]);

        // Admin visit must NOT record into PageView
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $this->actingAs($admin)
            ->get('/admin/analytics?range=30d')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Analytics')
                ->where('summary.total_consultations', 1)
                ->where('summary.qualified_leads', 1)
                ->where('summary.qualification_rate', 100)
                ->where('summary.total_page_views', 2)
                ->where('summary.audit_page_views', 1)
                ->where('leadSources.0.source', 'LinkedIn')
                ->where('leadSources.0.count', 1)
                ->where('popularPortfolio.0.slug', 'integrated-b2b-rebrand-and-platform-blueprint')
                ->where('popularPortfolio.0.views', 1)
                ->where('externalAnalytics.ga4_configured', false)
            );

        // Still 2 views (admin analytics route was NOT tracked)
        $this->assertSame(2, PageView::count());

        // Custom date range in the past returns genuine 0s and null rates (never fabricated numbers)
        $this->actingAs($admin)
            ->get('/admin/analytics?range=custom&from=2020-01-01&to=2020-01-31')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('summary.total_consultations', 0)
                ->where('summary.qualification_rate', null)
                ->where('summary.total_page_views', 0)
            );
    }

    public function test_analytics_rbac_allows_consultant_and_forbids_editor(): void
    {
        $consultant = (new User)->forceFill([
            'name' => 'Lead Consultant',
            'email' => 'an-consultant@ndc-agency.co.uk',
            'password' => Hash::make('ConsultPass2027!'),
            'role' => User::ROLE_CONSULTANT,
            'is_active' => true,
        ]);
        $consultant->save();

        $editor = (new User)->forceFill([
            'name' => 'Content Editor',
            'email' => 'an-editor@ndc-agency.co.uk',
            'password' => Hash::make('EditorPass2027!'),
            'role' => User::ROLE_EDITOR,
            'is_active' => true,
        ]);
        $editor->save();

        $this->actingAs($consultant)->get('/admin/analytics')->assertOk();
        $this->actingAs($editor)->get('/admin/analytics')->assertForbidden();
    }
}
