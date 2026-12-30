<?php

namespace App\Http\Controllers;

use App\Models\Post;
use App\Services\PublicContentCache;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Schema;

class SitemapController extends Controller
{
    public function index(Request $request): Response
    {
        // Key sitemap cache by configured APP_URL to prevent Host-header cache flooding.
        $hostKey = md5(rtrim((string) config('app.url', 'http://localhost'), '/'));

        $xml = PublicContentCache::rememberSitemap($hostKey, function () {
            $staticUrls = [
                ['loc' => url('/'), 'priority' => '1.0', 'changefreq' => 'weekly'],
                ['loc' => url('/capabilities'), 'priority' => '0.9', 'changefreq' => 'monthly'],
                ['loc' => url('/work'), 'priority' => '0.9', 'changefreq' => 'weekly'],
                ['loc' => url('/insights'), 'priority' => '0.85', 'changefreq' => 'weekly'],
                ['loc' => url('/process'), 'priority' => '0.8', 'changefreq' => 'monthly'],
                ['loc' => url('/about'), 'priority' => '0.8', 'changefreq' => 'monthly'],
                ['loc' => url('/audit'), 'priority' => '0.95', 'changefreq' => 'monthly'],
            ];

            $caseUrls = collect(PublicContentCache::caseStudies())->map(fn ($item) => [
                'loc' => url('/work/'.$item['slug']),
                'lastmod' => isset($item['updated_at']) ? date('Y-m-d', strtotime($item['updated_at'])) : now()->format('Y-m-d'),
                'priority' => '0.8',
                'changefreq' => 'monthly',
            ])->all();

            $postUrls = [];
            if (Schema::hasTable('posts')) {
                $postUrls = Post::live()
                    ->get(['slug', 'updated_at', 'published_at'])
                    ->map(fn ($post) => [
                        'loc' => url('/insights/'.$post->slug),
                        'lastmod' => ($post->updated_at ?? $post->published_at ?? now())->format('Y-m-d'),
                        'priority' => '0.75',
                        'changefreq' => 'weekly',
                    ])->all();
            }

            $legalUrls = collect(PublicContentCache::legalPages())->map(fn ($page) => [
                'loc' => url('/legal/'.$page['slug']),
                'lastmod' => isset($page['updated_at']) ? date('Y-m-d', strtotime($page['updated_at'])) : now()->format('Y-m-d'),
                'priority' => '0.3',
                'changefreq' => 'yearly',
            ])->all();

            if ($legalUrls === []) {
                $legalUrls = [
                    ['loc' => url('/legal/privacy'), 'priority' => '0.3', 'changefreq' => 'yearly'],
                    ['loc' => url('/legal/terms'), 'priority' => '0.3', 'changefreq' => 'yearly'],
                    ['loc' => url('/legal/sla'), 'priority' => '0.3', 'changefreq' => 'yearly'],
                ];
            }

            $all = array_merge($staticUrls, $legalUrls, $caseUrls, $postUrls);
            $today = now()->format('Y-m-d');

            $lines = [
                '<?xml version="1.0" encoding="UTF-8"?>',
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            ];

            foreach ($all as $entry) {
                $loc = htmlspecialchars($entry['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8');
                $lastmod = $entry['lastmod'] ?? $today;
                $lines[] = '  <url>';
                $lines[] = "    <loc>{$loc}</loc>";
                $lines[] = "    <lastmod>{$lastmod}</lastmod>";
                $lines[] = "    <changefreq>{$entry['changefreq']}</changefreq>";
                $lines[] = "    <priority>{$entry['priority']}</priority>";
                $lines[] = '  </url>';
            }

            $lines[] = '</urlset>';

            return implode("\n", $lines);
        });

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
            'Cache-Control' => 'public, max-age=1800, stale-while-revalidate=3600',
        ]);
    }

    public function robots(): Response
    {
        $sitemapUrl = url('/sitemap.xml');
        $body = implode("\n", [
            'User-agent: *',
            'Disallow: /admin',
            'Disallow: /admin/',
            '',
            "Sitemap: {$sitemapUrl}",
            '',
        ]);

        return response($body, 200, [
            'Content-Type' => 'text/plain; charset=UTF-8',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }
}
