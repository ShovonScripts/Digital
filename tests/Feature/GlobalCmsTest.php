<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Post;
use App\Models\SiteSetting;
use App\Models\Testimonial;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class GlobalCmsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_global_cms_updates_homepage_seo_ga4_social_and_featured_toggles(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        // Seed 1 verified testimonial and 1 live article to verify homepage toggle controls
        Testimonial::create([
            'client_name' => 'Oliver Sterling',
            'client_designation' => 'Managing Director',
            'company_name' => 'Sterling Industrial Ltd',
            'content' => 'Unified consultancy delivery that replaced three agencies.',
            'rating' => 5,
            'is_verified' => true,
            'is_featured' => true,
            'status' => Testimonial::STATUS_PUBLISHED,
            'sort_order' => 1,
        ]);

        Post::create([
            'slug' => 'executive-cms-governance',
            'title' => 'Executive CMS Governance',
            'excerpt' => 'How centralized content operations protect brand quality.',
            'content' => str_repeat('Structured editorial governance for modern executive teams. ', 20),
            'author_id' => $admin->id,
            'status' => Post::STATUS_PUBLISHED,
            'published_at' => now()->subHour(),
            'reading_time_minutes' => 2,
        ]);

        $payload = array_merge(SiteSetting::defaults(), [
            'hero_headline_prefix' => 'Clarity',
            'hero_headline_emphasis' => 'first.',
            'hero_headline_suffix' => 'Digital growth engineered under one roof.',
            'default_seo_title' => 'NDC Executive Growth Consultancy UK',
            'default_seo_description' => 'Custom homepage meta description managed directly in Global CMS.',
            'ga4_measurement_id' => 'G-NDC2026TEST',
            'linkedin_url' => 'https://www.linkedin.com/company/nasir-digital-consultancy',
            'youtube_url' => '',
            'footer_summary' => 'Updated executive footer positioning statement.',
            'nav_cta_label' => 'Request Audit',
            'nav_show_insights' => '0',
            'homepage_work_limit' => '3',
            'homepage_show_testimonials' => '0',
            'homepage_show_insights' => '0',
        ]);

        $this->actingAs($admin)
            ->patch('/admin/settings', ['settings' => $payload])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        // Public homepage reflects custom SEO, GA4 tag (after GDPR consent), CSP allowance, social JSON-LD, and disabled featured toggles
        $response = $this->withCookie('ndc_cookie_consent', 'accepted')->get('/');
        $response
            ->assertOk()
            ->assertSee('NDC Executive Growth Consultancy UK', false)
            ->assertSee('Custom homepage meta description managed directly in Global CMS.', false)
            ->assertSee('https://www.googletagmanager.com/gtag/js?id=G-NDC2026TEST', false)
            ->assertSee('https://www.linkedin.com/company/nasir-digital-consultancy', false)
            ->assertDontSee('https://www.youtube.com/@Nasdigitalgrowth', false)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Home')
                ->where('site.hero_headline_prefix', 'Clarity')
                ->where('site.nav_cta_label', 'Request Audit')
                ->where('site.nav_show_insights', '0')
                ->where('site.footer_summary', 'Updated executive footer positioning statement.')
                ->has('testimonials', 0)
                ->has('latestInsights', 0)
            );

        $csp = (string) $response->headers->get('Content-Security-Policy');
        if ($csp !== '') {
            $this->assertStringContainsString('https://www.googletagmanager.com', $csp);
        }

        // Admin routes must NEVER inject GA4 script
        $this->actingAs($admin)
            ->get('/admin/analytics')
            ->assertOk()
            ->assertDontSee('gtag/js?id=G-NDC2026TEST', false)
            ->assertInertia(fn (Assert $page) => $page
                ->where('externalAnalytics.ga4_configured', true)
                ->where('externalAnalytics.ga4_measurement_id', 'G-NDC2026TEST')
            );

        // Re-enable homepage testimonials & insights toggles -> both appear cleanly
        $payload['homepage_show_testimonials'] = '1';
        $payload['homepage_show_insights'] = '1';
        $this->actingAs($admin)->patch('/admin/settings', ['settings' => $payload])->assertRedirect();

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('testimonials', 1)
                ->has('latestInsights', 1)
                ->where('latestInsights.0.slug', 'executive-cms-governance')
            );

        $this->assertTrue(AuditLog::where('action', 'settings.updated')->exists());
    }

    public function test_global_cms_rejects_malicious_social_urls_invalid_ga4_and_non_super_admins(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        $invalidPayload = array_merge(SiteSetting::defaults(), [
            'ga4_measurement_id' => 'INVALID-XSS<script>',
            'linkedin_url' => 'javascript:alert(1)',
            'homepage_work_limit' => '99',
        ]);

        $this->actingAs($admin)
            ->patch('/admin/settings', ['settings' => $invalidPayload])
            ->assertSessionHasErrors([
                'settings.ga4_measurement_id',
                'settings.linkedin_url',
                'settings.homepage_work_limit',
            ]);

        $editor = (new User)->forceFill([
            'name' => 'Editor',
            'email' => 'cms-editor@ndc-agency.co.uk',
            'password' => Hash::make('EditorPass2027!'),
            'role' => User::ROLE_EDITOR,
            'is_active' => true,
        ]);
        $editor->save();

        $this->actingAs($editor)->get('/admin/settings')->assertForbidden();
        $this->actingAs($editor)->patch('/admin/settings', ['settings' => SiteSetting::defaults()])->assertForbidden();
    }
}
