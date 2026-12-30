<?php

namespace Tests\Feature;

use App\Models\CaseStudy;
use App\Models\EngagementModel;
use App\Models\LegalPage;
use App\Models\ProcessStage;
use App\Models\Service;
use App\Models\SiteSetting;
use App\Models\User;
use App\Models\WorkCategory;
use App\Services\PublicContentCache;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FullCmsControlTest extends TestCase
{
    use RefreshDatabase;

    private User $superAdmin;

    private User $editor;

    private User $consultant;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);

        $this->superAdmin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $this->editor = User::factory()->create(['role' => User::ROLE_EDITOR, 'is_active' => true]);
        $this->consultant = User::factory()->create(['role' => User::ROLE_CONSULTANT, 'is_active' => true]);
        PublicContentCache::clear();
    }

    public function test_short_name_and_per_page_seo_render_in_blade_head(): void
    {
        SiteSetting::updateOrCreate(['key' => 'short_name'], ['value' => 'Acme Advisory', 'group' => 'identity']);
        SiteSetting::updateOrCreate(['key' => 'seo_process_title'], ['value' => 'Custom Process SEO Title', 'group' => 'seo']);
        SiteSetting::updateOrCreate(['key' => 'seo_process_description'], ['value' => 'Custom process meta description.', 'group' => 'seo']);
        PublicContentCache::clear();

        $this->get('/process')
            ->assertOk()
            ->assertSee('<meta property="og:site_name" content="Acme Advisory">', false)
            ->assertSee('Custom Process SEO Title', false)
            ->assertSee('Custom process meta description.', false);
    }

    public function test_audit_page_receives_live_services_and_engagement_models(): void
    {
        Service::create([
            'slug' => 'ai-governance',
            'pillar_number' => '06',
            'title' => 'AI Governance Advisory',
            'short_label' => 'AI Governance',
            'tagline' => 'Govern AI safely.',
            'summary' => 'Executive AI advisory.',
            'description' => 'Full AI governance framework.',
            'deliverables' => ['Risk Policy'],
            'outcomes' => ['Safe Adoption'],
            'sort_order' => 6,
            'is_active' => true,
        ]);

        $this->get('/audit')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Audit')
                ->has('services', 6)
                ->has('engagementModels', 3)
            );
    }

    public function test_capabilities_full_crud_image_upload_and_rbac(): void
    {
        Storage::fake('public');

        $this->actingAs($this->consultant)
            ->post('/admin/capabilities', ['title' => 'Blocked'])
            ->assertForbidden();

        $image = UploadedFile::fake()->image('pillar.png', 1000, 667);

        $this->actingAs($this->editor)
            ->post('/admin/capabilities', [
                'pillar_number' => '06',
                'title' => 'AI Advisory',
                'short_label' => 'AI Lab',
                'tagline' => 'Practical AI execution.',
                'summary' => 'Workflow automation and governance.',
                'description' => 'Complete AI advisory pillar.',
                'deliverables' => ['Audit', 'Roadmap'],
                'outcomes' => ['Faster ops'],
                'sort_order' => 6,
                'is_active' => true,
                'image' => $image,
            ])
            ->assertRedirect();

        $created = Service::where('slug', 'ai-advisory')->firstOrFail();
        $this->assertSame('AI Lab', $created->short_label);
        $this->assertStringStartsWith('/storage/uploads/services/', (string) $created->image_path);

        $this->actingAs($this->editor)
            ->post("/admin/capabilities/{$created->id}", [
                'pillar_number' => '06',
                'title' => 'AI Advisory & Ops',
                'short_label' => 'AI Ops',
                'tagline' => 'Updated tagline.',
                'summary' => 'Updated summary.',
                'description' => 'Updated description.',
                'deliverables' => ['Audit'],
                'outcomes' => ['ROI'],
                'sort_order' => 6,
                'is_active' => true,
            ])
            ->assertRedirect();

        $this->assertSame('AI Advisory & Ops', $created->fresh()->title);

        $this->actingAs($this->editor)
            ->delete("/admin/capabilities/{$created->id}")
            ->assertRedirect();

        $this->assertDatabaseMissing('services', ['id' => $created->id]);
    }

    public function test_work_categories_crud_and_case_study_validation(): void
    {
        $this->actingAs($this->editor)
            ->post('/admin/work/categories', [
                'name' => 'AI Automation',
                'short_label' => 'AI',
                'slug' => 'ai-automation',
                'sort_order' => 6,
            ])
            ->assertRedirect();

        $category = WorkCategory::where('slug', 'ai-automation')->firstOrFail();

        $this->actingAs($this->editor)
            ->post('/admin/work', [
                'title' => 'Custom AI Case',
                'slug' => 'custom-ai-case',
                'client_sector' => 'UK SaaS',
                'category' => 'ai-automation',
                'disciplines' => ['Strategic Consultancy'],
                'summary' => 'Summary text.',
                'challenge' => 'Challenge text.',
                'diagnosis' => 'Diagnosis text.',
                'execution' => 'Execution text.',
                'thumbnail_path' => '/images/ndc/work-digital-platform.webp',
                'is_featured' => false,
                'is_published' => true,
                'sort_order' => 10,
            ])
            ->assertRedirect();

        $caseStudy = CaseStudy::where('slug', 'custom-ai-case')->firstOrFail();
        $this->assertSame('ai-automation', $caseStudy->category);

        // Cannot delete category while referenced by a case study
        $this->actingAs($this->editor)
            ->delete("/admin/work/categories/{$category->id}")
            ->assertSessionHas('error');

        $this->assertDatabaseHas('work_categories', ['id' => $category->id]);

        // Public /work receives dynamic categories
        $this->get('/work')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Work')
                ->has('workCategories', 6)
            );
    }

    public function test_legal_pages_process_stages_and_engagement_models_cms(): void
    {
        $this->actingAs($this->consultant)
            ->get('/admin/content')
            ->assertForbidden();

        $privacy = LegalPage::where('slug', 'privacy')->firstOrFail();
        $this->actingAs($this->editor)
            ->patch("/admin/content/legal/{$privacy->id}", [
                'title' => 'Privacy Policy Updated',
                'body_markdown' => 'Updated legal copy for {{company_name}}.',
                'seo_title' => 'Privacy SEO Custom',
            ])
            ->assertRedirect();

        $this->get('/legal/privacy')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Legal')
                ->where('title', 'Privacy Policy Updated')
                ->where('seoTitle', 'Privacy SEO Custom')
                ->where('bodyMarkdown', fn ($body) => str_contains($body, 'NASIR DIGITAL CONSULTANCY LIMITED'))
            );

        // Cannot delete core legal page
        $this->actingAs($this->editor)
            ->delete("/admin/content/legal/{$privacy->id}")
            ->assertSessionHas('error');

        $stage = ProcessStage::firstOrFail();
        $this->actingAs($this->editor)
            ->patch("/admin/content/process/{$stage->id}", [
                'step_number' => $stage->step_number,
                'title' => 'Updated Discovery Phase',
                'duration_label' => 'Days 1–5',
                'window_label' => 'Week 1',
                'home_summary' => 'Custom home summary.',
                'process_summary' => 'Custom process summary.',
                'outputs' => ['Audit Deck'],
                'sort_order' => 1,
                'is_active' => true,
            ])
            ->assertRedirect();

        $model = EngagementModel::firstOrFail();
        $this->actingAs($this->editor)
            ->patch("/admin/content/models/{$model->id}", [
                'code' => 'Model 01',
                'name' => 'Rapid Diagnostic',
                'cadence' => '5 Business Days',
                'ideal_for' => 'Fast clarity.',
                'includes' => ['Executive review'],
                'is_highlighted' => false,
                'sort_order' => 1,
                'is_active' => true,
            ])
            ->assertRedirect();

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Home')
                ->where('processStages.0.title', 'Updated Discovery Phase')
                ->where('engagementModels.0.name', 'Rapid Diagnostic')
            );
    }

    public function test_site_settings_rejects_svg_favicon_invalid_hex_and_unsafe_nav_urls(): void
    {
        Storage::fake('public');

        $baseSettings = [
            'company_name' => 'NASIR DIGITAL CONSULTANCY LIMITED',
            'short_name' => 'Nasir Digital Consultancy',
            'company_number' => '15349586',
            'registration_jurisdiction' => 'Registered in England & Wales',
            'office_address' => '22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom',
            'contact_email' => 'info@ndc-agency.co.uk',
            'whatsapp_number' => '+44 7449 728800',
            'whatsapp_link' => 'https://wa.me/447449728800',
            'business_hours' => 'Monday – Saturday, 9:00 AM – 8:00 PM GMT',
            'availability_label' => 'Accepting Q1 2027 Advisory Partners',
        ];

        $this->actingAs($this->superAdmin)
            ->patch('/admin/settings', [
                'settings' => [
                    ...$baseSettings,
                    'theme_color_forest' => 'not-a-color',
                ],
            ])
            ->assertSessionHasErrors('settings.theme_color_forest');

        $this->actingAs($this->superAdmin)
            ->patch('/admin/settings', [
                'settings' => [
                    ...$baseSettings,
                    'nav_links_json' => json_encode([['label' => 'Evil', 'href' => 'javascript:alert(1)']]),
                ],
            ])
            ->assertSessionHasErrors('settings.nav_links_json');

        $svgFavicon = UploadedFile::fake()->createWithContent('icon.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
        $this->actingAs($this->superAdmin)
            ->post('/admin/settings/media', [
                'slot' => 'favicon_path',
                'file' => $svgFavicon,
            ])
            ->assertSessionHasErrors('file');

        $pngLogo = UploadedFile::fake()->image('logo.png', 320, 80);
        $this->actingAs($this->superAdmin)
            ->post('/admin/settings/media', [
                'slot' => 'logo_path',
                'file' => $pngLogo,
            ])
            ->assertRedirect();

        $savedLogo = SiteSetting::where('key', 'logo_path')->value('value');
        $this->assertStringStartsWith('/storage/uploads/site/', (string) $savedLogo);

        $this->actingAs($this->superAdmin)
            ->delete('/admin/settings/media', ['slot' => 'logo_path'])
            ->assertRedirect();

        $this->assertSame('', SiteSetting::where('key', 'logo_path')->value('value'));
    }

    public function test_theme_colors_and_custom_nav_save_and_render_with_nonce(): void
    {
        $this->actingAs($this->superAdmin)
            ->patch('/admin/settings', [
                'settings' => [
                    'company_name' => 'NASIR DIGITAL CONSULTANCY LIMITED',
                    'short_name' => 'NDC',
                    'company_number' => '15349586',
                    'registration_jurisdiction' => 'Registered in England & Wales',
                    'office_address' => '22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom',
                    'contact_email' => 'info@ndc-agency.co.uk',
                    'whatsapp_number' => '+44 7449 728800',
                    'whatsapp_link' => 'https://wa.me/447449728800',
                    'business_hours' => 'Monday – Saturday, 9:00 AM – 8:00 PM GMT',
                    'availability_label' => 'Open Q1 2027',
                    'theme_color_forest' => '#144438',
                    'nav_links_json' => json_encode([
                        ['label' => 'Services', 'href' => '/capabilities'],
                        ['label' => 'Portfolio', 'href' => '/work'],
                    ]),
                ],
            ])
            ->assertRedirect();

        $this->get('/')
            ->assertOk()
            ->assertSee('--color-forest: #144438;', false);
    }

    public function test_reseed_preserves_customized_cms_content_and_work_categories(): void
    {
        LegalPage::where('slug', 'privacy')->update(['title' => 'Custom Privacy Heading']);
        ProcessStage::where('step_number', '01')->update(['title' => 'Custom Stage One']);
        WorkCategory::where('slug', 'video')->update(['name' => 'Cinema Video']);
        EngagementModel::where('name', 'Diagnostic Sprint')->update(['cadence' => '3 Days']);

        $this->seed(DatabaseSeeder::class);

        $this->assertSame('Custom Privacy Heading', LegalPage::where('slug', 'privacy')->value('title'));
        $this->assertSame('Custom Stage One', ProcessStage::where('step_number', '01')->value('title'));
        $this->assertSame('Cinema Video', WorkCategory::where('slug', 'video')->value('name'));
        $this->assertSame('3 Days', EngagementModel::where('name', 'Diagnostic Sprint')->value('cadence'));
    }
}
