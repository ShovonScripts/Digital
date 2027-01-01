<?php

namespace Tests\Feature;

use App\Models\CaseStudy;
use App\Models\Faq;
use App\Models\PageView;
use App\Models\Post;
use App\Models\Service;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ModernUiUxTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_search_returns_only_published_content_and_escapes_like_wildcards(): void
    {
        Service::create([
            'slug' => 'strategy-search',
            'pillar_number' => '01',
            'title' => 'Executive Strategy Sprint',
            'tagline' => 'Boardroom strategy sprint.',
            'summary' => 'Senior boardroom strategy review.',
            'description' => 'Full commercial diagnosis.',
            'deliverables' => ['Audit'],
            'outcomes' => ['Clarity'],
            'is_active' => true,
            'sort_order' => 1,
        ]);

        Service::create([
            'slug' => 'hidden-service',
            'pillar_number' => '02',
            'title' => 'Hidden Strategy Service',
            'tagline' => 'Hidden tagline.',
            'summary' => 'Should never appear.',
            'description' => 'Inactive.',
            'deliverables' => [],
            'outcomes' => [],
            'is_active' => false,
            'sort_order' => 2,
        ]);

        CaseStudy::create([
            'slug' => 'published-strategy-case',
            'title' => 'Alpha Strategy Blueprint',
            'category' => 'consultancy',
            'client_sector' => 'UK B2B',
            'disciplines' => ['Strategy'],
            'summary' => 'Turnaround strategy engagement.',
            'challenge' => 'Legacy pipeline.',
            'diagnosis' => 'Fragmented funnel.',
            'execution' => 'Unified execution.',
            'metrics' => [],
            'is_published' => true,
            'sort_order' => 1,
        ]);

        CaseStudy::create([
            'slug' => 'draft-strategy-case',
            'title' => 'Secret Draft Strategy',
            'category' => 'consultancy',
            'client_sector' => 'Stealth',
            'disciplines' => ['Strategy'],
            'summary' => 'Unpublished draft.',
            'challenge' => 'None.',
            'diagnosis' => 'None.',
            'execution' => 'None.',
            'metrics' => [],
            'is_published' => false,
            'sort_order' => 2,
        ]);

        Post::create([
            'slug' => 'live-strategy-post',
            'title' => 'Published Strategy Briefing',
            'excerpt' => 'How to structure strategy.',
            'content' => '## Heading One\n\nBody text about strategy.',
            'status' => Post::STATUS_PUBLISHED,
            'published_at' => now()->subDay(),
            'reading_time_minutes' => 3,
        ]);

        Post::create([
            'slug' => 'draft-strategy-post',
            'title' => 'Unpublished Strategy Draft',
            'excerpt' => 'Draft only.',
            'content' => 'Internal draft.',
            'status' => Post::STATUS_DRAFT,
            'reading_time_minutes' => 2,
        ]);

        Faq::create([
            'question' => 'How does strategy discovery work?',
            'answer' => 'We run a 30-minute diagnostic call.',
            'is_published' => true,
            'sort_order' => 1,
        ]);

        $response = $this->getJson('/search?q=strategy');
        $response->assertOk();
        $titles = collect($response->json('results'))->pluck('title')->all();

        $this->assertContains('Executive Strategy Sprint', $titles);
        $this->assertContains('Alpha Strategy Blueprint', $titles);
        $this->assertContains('Published Strategy Briefing', $titles);
        $this->assertContains('How does strategy discovery work?', $titles);

        $this->assertNotContains('Hidden Strategy Service', $titles);
        $this->assertNotContains('Secret Draft Strategy', $titles);
        $this->assertNotContains('Unpublished Strategy Draft', $titles);

        // Short query returns empty list
        $this->getJson('/search?q=a')->assertOk()->assertJson(['results' => []]);

        // LIKE wildcard does not dump everything
        $this->getJson('/search?q=%25%25')->assertOk()->assertJson(['results' => []]);

        // Search calls must NOT create PageView analytics rows
        $this->assertSame(0, PageView::count());
    }

    public function test_public_subpages_include_breadcrumb_json_ld_and_pwa_manifest(): void
    {
        $response = $this->get('/capabilities');
        $response->assertOk();
        $html = $response->getContent();

        $this->assertStringContainsString('"@type":"BreadcrumbList"', $html);
        $this->assertStringContainsString('manifest.webmanifest', $html);
        $this->assertStringContainsString('icons/icon-192.png', $html);
        $this->assertStringContainsString("serviceWorker.register('/sw.js'", $html);

        $this->assertFileExists(public_path('manifest.webmanifest'));
        $this->assertFileExists(public_path('sw.js'));
        $this->assertFileExists(public_path('offline.html'));
        $this->assertFileExists(public_path('icons/icon-192.png'));
        $this->assertFileExists(public_path('icons/icon-512.png'));

        $manifest = json_decode((string) file_get_contents(public_path('manifest.webmanifest')), true);
        $this->assertIsArray($manifest);
        $this->assertSame('standalone', $manifest['display'] ?? null);
    }

    public function test_security_headers_allow_manifest_and_worker_self_when_csp_enabled(): void
    {
        // Only assert if Vite hot file is absent
        if (file_exists(public_path('hot'))) {
            $this->markTestSkipped('Vite HMR hot file present.');
        }

        $response = $this->get('/');
        $csp = (string) $response->headers->get('Content-Security-Policy');

        $this->assertStringContainsString("manifest-src 'self'", $csp);
        $this->assertStringContainsString("worker-src 'self'", $csp);
        $this->assertStringNotContainsString("script-src 'self' 'unsafe-inline'", $csp);
    }
}
