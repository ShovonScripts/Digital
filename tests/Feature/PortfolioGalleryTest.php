<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\CaseStudy;
use App\Models\CaseStudyImage;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PortfolioGalleryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_advanced_portfolio_metadata_gallery_upload_reorder_and_delete(): void
    {
        Storage::fake('public');
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        $this->actingAs($admin)->post('/admin/work', [
            'title' => 'Global FinTech Design System',
            'client_sector' => 'UK FinTech',
            'client_name' => 'Sterling FinTech Ltd',
            'client_website' => 'https://sterling-fintech.co.uk',
            'category' => 'graphics',
            'disciplines' => ['Brand Systems', 'Web Engineering'],
            'technologies' => ['Figma', 'React', 'Laravel'],
            'summary' => 'Complete multi-brand design system and portal.',
            'challenge' => 'Disjointed product interfaces.',
            'diagnosis' => 'No shared component specification.',
            'execution' => 'Built tokenized Figma & React system.',
            'results' => 'Unified 4 digital products under one identity.',
            'metrics' => [['label' => 'Products Unified', 'value' => '4']],
            'seo_title' => 'FinTech Design System Case Study | NDC',
            'seo_description' => 'How NDC unified four UK FinTech products.',
            'gallery_uploads' => [
                UploadedFile::fake()->image('frame-1.jpg', 1200, 800),
                UploadedFile::fake()->image('frame-2.png', 1200, 800),
            ],
            'is_featured' => false,
            'is_published' => true,
            'sort_order' => 25,
        ])->assertRedirect();

        $study = CaseStudy::with('images')->where('title', 'Global FinTech Design System')->firstOrFail();
        $this->assertSame('Sterling FinTech Ltd', $study->client_name);
        $this->assertSame(['Figma', 'React', 'Laravel'], $study->technologies);
        $this->assertCount(2, $study->images);
        $this->assertStringEndsWith('.webp', $study->images[0]->image_path);

        // Public detail renders SEO override, client info, stack, results, and gallery
        $publicResp = $this->get("/work/{$study->slug}");
        $publicResp->assertOk();
        $publicResp->assertSee('FinTech Design System Case Study | NDC', false);
        $publicResp->assertSee('Sterling FinTech Ltd', false);

        // Upload additional batch image
        $this->actingAs($admin)->post("/admin/work/{$study->id}/images", [
            'images' => [UploadedFile::fake()->image('frame-3.jpg', 1400, 900)],
        ])->assertRedirect();

        $study->refresh();
        $this->assertCount(3, $study->images);

        // Reorder images + update alt text
        $first = $study->images[0];
        $second = $study->images[1];
        $this->actingAs($admin)->patch("/admin/work/{$study->id}/images/reorder", [
            'items' => [
                ['id' => $second->id, 'sort_order' => 1, 'alt_text' => 'Primary Brand Specimen'],
                ['id' => $first->id, 'sort_order' => 2, 'alt_text' => 'Secondary Layout Grid'],
            ],
        ])->assertRedirect();

        $this->assertDatabaseHas('case_study_images', [
            'id' => $second->id,
            'sort_order' => 1,
            'alt_text' => 'Primary Brand Specimen',
        ]);

        // Cross-project IDOR delete blocked (404)
        $otherStudy = CaseStudy::where('id', '!=', $study->id)->firstOrFail();
        $this->actingAs($admin)
            ->delete("/admin/work/{$otherStudy->id}/images/{$first->id}")
            ->assertNotFound();

        // Legitimate gallery delete works and logs audit event
        $this->actingAs($admin)
            ->delete("/admin/work/{$study->id}/images/{$first->id}")
            ->assertRedirect();
        $this->assertDatabaseMissing('case_study_images', ['id' => $first->id]);
        $this->assertTrue(AuditLog::where('action', 'case_study.gallery_image_deleted')->exists());
    }

    public function test_consultant_cannot_manage_portfolio_galleries_and_svg_gallery_upload_rejected(): void
    {
        Storage::fake('public');
        $study = CaseStudy::firstOrFail();

        $consultant = (new User)->forceFill([
            'name' => 'Lead Consultant',
            'email' => 'gallery-consultant@ndc-agency.co.uk',
            'password' => Hash::make('ConsultPass2027!'),
            'role' => User::ROLE_CONSULTANT,
            'is_active' => true,
        ]);
        $consultant->save();

        $this->actingAs($consultant)
            ->post("/admin/work/{$study->id}/images", [
                'images' => [UploadedFile::fake()->image('a.jpg', 800, 600)],
            ])
            ->assertForbidden();

        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $svg = UploadedFile::fake()->createWithContent('bad.svg', '<svg onload="alert(1)"></svg>');
        $this->actingAs($admin)
            ->post("/admin/work/{$study->id}/images", ['images' => [$svg]])
            ->assertSessionHasErrors('images.0');
    }
}
