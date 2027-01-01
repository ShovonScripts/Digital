<?php

namespace App\Http\Controllers;

use App\Models\Post;
use App\Models\SiteSetting;
use App\Services\PublicContentCache;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InsightController extends Controller
{
    public function index(Request $request): Response
    {
        $search = mb_substr(trim($this->queryStringParam($request, 'search')), 0, 120);
        $categorySlug = trim($this->queryStringParam($request, 'category'));
        $tag = trim($this->queryStringParam($request, 'tag'));

        $query = Post::live()
            ->select([
                'id',
                'category_id',
                'author_id',
                'title',
                'slug',
                'excerpt',
                'featured_image_path',
                'tags',
                'published_at',
                'created_at',
                'reading_time_minutes',
            ])
            ->with(['category:id,name,slug', 'author:id,name']);

        if ($search !== '') {
            $escaped = $this->escapeLike($search);
            $query->where(function ($q) use ($escaped) {
                $q->whereRaw("title LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("excerpt LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("content LIKE ? ESCAPE '!'", ["%{$escaped}%"]);
            });
        }

        if ($categorySlug !== '') {
            $query->whereHas('category', fn ($q) => $q->where('slug', $categorySlug));
        }

        if ($tag !== '') {
            $query->whereJsonContains('tags', $tag);
        }

        $posts = $query->paginate(9)->withQueryString();

        $categories = PublicContentCache::insightCategories();
        $availableTags = PublicContentCache::insightTags();

        $site = SiteSetting::getAllCached();
        $defaultOg = ! empty($site['default_og_image_path'])
            ? url($site['default_og_image_path'])
            : asset('images/ndc/hero-boardroom.jpg');

        return Inertia::render('Insights', [
            'posts' => $posts,
            'categories' => $categories,
            'availableTags' => $availableTags,
            'filters' => [
                'search' => $search,
                'category' => $categorySlug,
                'tag' => $tag,
            ],
        ])->withViewData([
            'seo' => [
                'title' => $site['seo_insights_title'] ?? 'Executive Insights & Briefings | Nasir Digital Consultancy (NDC)',
                'description' => $site['seo_insights_description'] ?? 'Practical strategy briefs, engineering notes, brand systems thinking, and full-funnel growth perspectives from Nasir Digital Consultancy.',
                'image' => $defaultOg,
                'type' => 'website',
                'canonical' => url('/insights'),
                'breadcrumbs' => [
                    ['name' => 'Home', 'url' => url('/')],
                    ['name' => 'Insights', 'url' => url('/insights')],
                ],
            ],
        ]);
    }

    public function show(string $slug): Response
    {
        $post = PublicContentCache::postBySlug($slug);
        abort_if($post === null, 404);

        $related = PublicContentCache::relatedPosts(
            (int) $post['id'],
            isset($post['category_id']) ? (int) $post['category_id'] : null,
            3
        );

        $site = SiteSetting::getAllCached();
        $canonical = ($post['canonical_url'] ?? null) ?: url('/insights/'.$post['slug']);
        $ogImage = ! empty($post['featured_image_path']) ? url($post['featured_image_path']) : asset('images/ndc/hero-boardroom.jpg');
        $publishedRaw = $post['published_at'] ?? $post['created_at'] ?? null;
        $publishedIso = $publishedRaw ? Carbon::parse($publishedRaw)->toIso8601String() : null;
        $modifiedIso = ! empty($post['updated_at']) ? Carbon::parse($post['updated_at'])->toIso8601String() : null;
        $authorName = $post['author']['name'] ?? 'NDC Editorial Desk';

        $articleJsonLd = [
            '@context' => 'https://schema.org',
            '@type' => 'Article',
            'headline' => $post['title'],
            'description' => ($post['seo_description'] ?? null) ?: ($post['excerpt'] ?? ''),
            'image' => [$ogImage],
            'datePublished' => $publishedIso,
            'dateModified' => $modifiedIso,
            'author' => [
                '@type' => 'Person',
                'name' => $authorName,
            ],
            'publisher' => [
                '@type' => 'Organization',
                'name' => $site['company_name'] ?? 'NASIR DIGITAL CONSULTANCY LIMITED',
                'url' => url('/'),
            ],
            'mainEntityOfPage' => [
                '@type' => 'WebPage',
                '@id' => $canonical,
            ],
        ];

        return Inertia::render('InsightShow', [
            'post' => $post,
            'related' => $related,
            'canonicalUrl' => $canonical,
        ])->withViewData([
            'seo' => [
                'title' => ($post['seo_title'] ?? null) ?: ($post['title'].' | NDC Insights'),
                'description' => ($post['seo_description'] ?? null) ?: ($post['excerpt'] ?? ''),
                'image' => $ogImage,
                'type' => 'article',
                'canonical' => $canonical,
                'published_time' => $publishedIso,
                'modified_time' => $modifiedIso,
                'author' => $authorName,
                'jsonLd' => $articleJsonLd,
                'breadcrumbs' => [
                    ['name' => 'Home', 'url' => url('/')],
                    ['name' => 'Insights', 'url' => url('/insights')],
                    ...(! empty($post['category']['name']) && ! empty($post['category']['slug'])
                        ? [['name' => $post['category']['name'], 'url' => url('/insights?category='.rawurlencode($post['category']['slug']))]]
                        : []),
                    ['name' => $post['title'], 'url' => $canonical],
                ],
            ],
        ]);
    }
}
