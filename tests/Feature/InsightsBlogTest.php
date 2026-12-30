<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\BlogCategory;
use App\Models\Post;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class InsightsBlogTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_editorial_lifecycle_scheduling_seo_sitemap_search_and_related_articles(): void
    {
        Storage::fake('public');
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $strategyCat = BlogCategory::where('slug', 'digital-strategy')->firstOrFail();
        $engCat = BlogCategory::where('slug', 'web-app-engineering')->firstOrFail();

        // 1. Draft article stays private
        $this->actingAs($admin)->post('/admin/insights', [
            'title' => 'Internal Draft Strategy Memo',
            'excerpt' => 'Draft summary not ready for external publication.',
            'content' => str_repeat('Executive digital diagnostic methodology and governance notes. ', 15),
            'category_id' => $strategyCat->id,
            'status' => 'draft',
            'tags' => 'Strategy, Internal',
        ])->assertRedirect();

        // 2. Future scheduled article stays hidden until publish timestamp
        $this->actingAs($admin)->post('/admin/insights', [
            'title' => 'Upcoming Q2 Executive Briefing',
            'excerpt' => 'Scheduled for future release.',
            'content' => str_repeat('Scheduled insight covering commercial demand capture. ', 20),
            'category_id' => $strategyCat->id,
            'status' => 'scheduled',
            'published_at' => now()->addDays(5)->toDateTimeString(),
            'tags' => 'Strategy, Forecast',
        ])->assertRedirect();

        // 3. Past-scheduled article automatically goes live (zero-cron compatible)
        $this->actingAs($admin)->post('/admin/insights', [
            'title' => 'Due Scheduled Growth Blueprint',
            'excerpt' => 'This scheduled post timestamp has already passed.',
            'content' => str_repeat('Consolidating fragmented digital agencies into one accountable operating rhythm. ', 60),
            'category_id' => $strategyCat->id,
            'status' => 'scheduled',
            'published_at' => now()->subHour()->toDateTimeString(),
            'tags' => 'Strategy, Retainer',
        ])->assertRedirect();

        // 4. Published article with featured WebP image, custom SEO & canonical URL
        $this->actingAs($admin)->post('/admin/insights', [
            'title' => 'Why B2B Sites Fail Technical Due Diligence',
            'slug' => 'b2b-technical-due-diligence',
            'excerpt' => 'A practical checklist for engineering, SEO, and visual credibility.',
            'content' => "## Diagnostic Baseline\n\n".str_repeat('Modern buyers evaluate software reliability and brand clarity before booking a call. ', 50),
            'category_id' => $engCat->id,
            'author_id' => $admin->id,
            'author_title' => 'Managing Partner',
            'status' => 'published',
            'tags' => 'Laravel, Architecture, Due Diligence',
            'seo_title' => 'B2B Due Diligence Checklist | NDC',
            'seo_description' => 'Audit-grade engineering and UX standards for commercial websites.',
            'canonical_url' => 'https://ndc-agency.co.uk/insights/b2b-technical-due-diligence',
            'featured_image' => UploadedFile::fake()->image('cover.jpg', 1600, 900),
        ])->assertRedirect();

        $draft = Post::where('title', 'Internal Draft Strategy Memo')->firstOrFail();
        $future = Post::where('title', 'Upcoming Q2 Executive Briefing')->firstOrFail();
        $dueScheduled = Post::where('title', 'Due Scheduled Growth Blueprint')->firstOrFail();
        $published = Post::where('slug', 'b2b-technical-due-diligence')->firstOrFail();

        $this->assertStringEndsWith('.webp', (string) $published->featured_image_path);
        $this->assertGreaterThanOrEqual(3, $published->reading_time_minutes);

        // Draft and future scheduled return 404 publicly
        $this->get("/insights/{$draft->slug}")->assertNotFound();
        $this->get("/insights/{$future->slug}")->assertNotFound();

        // Public index shows ONLY the 2 live articles (published + due-scheduled)
        $this->get('/insights')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Insights')
                ->has('posts.data', 2)
            );

        // Search, category, and tag filters work cleanly
        $this->get('/insights?search=Diligence')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('posts.data', 1)
                ->where('posts.data.0.slug', 'b2b-technical-due-diligence')
            );

        $this->get('/insights?category=digital-strategy')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('posts.data', 1)
                ->where('posts.data.0.slug', $dueScheduled->slug)
            );

        $this->get('/insights?tag=Laravel')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('posts.data', 1)
                ->where('posts.data.0.slug', 'b2b-technical-due-diligence')
            );

        // Article detail page renders SEO, canonical, OG article meta, Article JSON-LD, and related posts
        $this->get('/insights/b2b-technical-due-diligence')
            ->assertOk()
            ->assertSee('B2B Due Diligence Checklist | NDC', false)
            ->assertSee('https://ndc-agency.co.uk/insights/b2b-technical-due-diligence', false)
            ->assertSee('property="og:type" content="article"', false)
            ->assertSee('"@type":"Article"', false)
            ->assertInertia(fn (Assert $page) => $page
                ->component('InsightShow')
                ->where('post.slug', 'b2b-technical-due-diligence')
                ->has('related', 1)
            );

        // XML Sitemap includes /insights and live articles ONLY (excludes draft & future-scheduled)
        $this->get('/sitemap.xml')
            ->assertOk()
            ->assertSee('/insights</loc>', false)
            ->assertSee('/insights/b2b-technical-due-diligence</loc>', false)
            ->assertSee("/insights/{$dueScheduled->slug}</loc>", false)
            ->assertDontSee("/insights/{$draft->slug}</loc>", false)
            ->assertDontSee("/insights/{$future->slug}</loc>", false);

        // Archive removes article publicly; restore brings it back
        $this->actingAs($admin)->delete("/admin/insights/{$published->id}")->assertRedirect();
        $this->get('/insights/b2b-technical-due-diligence')->assertNotFound();

        $this->actingAs($admin)->post("/admin/insights/{$published->id}/restore")->assertRedirect();
        $this->get('/insights/b2b-technical-due-diligence')->assertOk();

        // Category management + audit logging
        $this->actingAs($admin)->post('/admin/insights/categories', [
            'name' => 'Commercial Operations',
            'description' => 'Workflow automation and CRM architecture.',
        ])->assertRedirect();

        $newCat = BlogCategory::where('slug', 'commercial-operations')->firstOrFail();
        $this->actingAs($admin)->delete("/admin/insights/categories/{$newCat->id}")->assertRedirect();

        $this->assertTrue(AuditLog::where('action', 'post.created')->exists());
        $this->assertTrue(AuditLog::where('action', 'post.deleted')->exists());
        $this->assertTrue(AuditLog::where('action', 'post.restored')->exists());
        $this->assertTrue(AuditLog::where('action', 'blog_category.created')->exists());
        $this->assertTrue(AuditLog::where('action', 'blog_category.deleted')->exists());
    }

    public function test_rbac_svg_blocking_and_canonical_url_validation(): void
    {
        Storage::fake('public');

        $consultant = (new User)->forceFill([
            'name' => 'Lead Consultant',
            'email' => 'blog-consultant@ndc-agency.co.uk',
            'password' => Hash::make('ConsultPass2027!'),
            'role' => User::ROLE_CONSULTANT,
            'is_active' => true,
        ]);
        $consultant->save();

        $editor = (new User)->forceFill([
            'name' => 'Editorial Lead',
            'email' => 'blog-editor@ndc-agency.co.uk',
            'password' => Hash::make('EditorPass2027!'),
            'role' => User::ROLE_EDITOR,
            'is_active' => true,
        ]);
        $editor->save();

        // Consultant is forbidden from Insights CMS
        $this->actingAs($consultant)->get('/admin/insights')->assertForbidden();
        $this->actingAs($consultant)->post('/admin/insights', [
            'title' => 'Unauthorized',
            'excerpt' => 'Should fail.',
            'content' => str_repeat('Unauthorized attempt. ', 10),
            'status' => 'draft',
        ])->assertForbidden();

        // Editor CAN access Insights CMS
        $this->actingAs($editor)->get('/admin/insights')->assertOk();

        // SVG upload & javascript: canonical URL are rejected
        $svg = UploadedFile::fake()->createWithContent('xss.svg', '<svg onload="alert(1)"></svg>');
        $this->actingAs($editor)->post('/admin/insights', [
            'title' => 'Security Validation Test',
            'excerpt' => 'Testing strict file and URL hygiene.',
            'content' => str_repeat('Validating strict security gates on editorial uploads. ', 10),
            'status' => 'draft',
            'canonical_url' => 'javascript:alert(1)',
            'featured_image' => $svg,
        ])->assertSessionHasErrors(['canonical_url', 'featured_image']);

        // Scheduled post without published_at fails validation
        $this->actingAs($editor)->post('/admin/insights', [
            'title' => 'Missing Schedule Time',
            'excerpt' => 'Must require published_at.',
            'content' => str_repeat('Scheduled publication requires an explicit timestamp. ', 10),
            'status' => 'scheduled',
        ])->assertSessionHasErrors(['published_at']);
    }
}
