<?php

namespace App\Http\Controllers;

use App\Models\BlogCategory;
use App\Models\Post;
use App\Models\SiteSetting;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InsightController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $categorySlug = trim((string) $request->query('category', ''));
        $tag = trim((string) $request->query('tag', ''));

        $query = Post::live()
            ->with(['category:id,name,slug', 'author:id,name']);

        if ($search !== '') {
            $escaped = addcslashes($search, '%_\\');
            $query->where(function ($q) use ($escaped) {
                $q->where('title', 'like', "%{$escaped}%")
                    ->orWhere('excerpt', 'like', "%{$escaped}%")
                    ->orWhere('content', 'like', "%{$escaped}%");
            });
        }

        if ($categorySlug !== '') {
            $query->whereHas('category', fn ($q) => $q->where('slug', $categorySlug));
        }

        if ($tag !== '') {
            $escapedTag = addcslashes($tag, '%_\\"');
            $query->where('tags', 'like', "%\"{$escapedTag}\"%");
        }

        $posts = $query->paginate(9)->withQueryString();

        $categories = BlogCategory::query()
            ->withCount(['posts' => fn ($q) => $q->live()])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'description']);

        $availableTags = Post::live()
            ->whereNotNull('tags')
            ->pluck('tags')
            ->flatten()
            ->filter(fn ($item) => is_string($item) && trim($item) !== '')
            ->map(fn ($item) => trim($item))
            ->unique()
            ->sort()
            ->values()
            ->take(24)
            ->all();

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
                'title' => 'Executive Insights & Briefings | Nasir Digital Consultancy (NDC)',
                'description' => 'Practical strategy briefs, engineering notes, brand systems thinking, and full-funnel growth perspectives from Nasir Digital Consultancy.',
                'image' => asset('images/ndc/hero-boardroom.jpg'),
                'type' => 'website',
                'canonical' => url('/insights'),
            ],
        ]);
    }

    public function show(string $slug): Response
    {
        $post = Post::live()
            ->with(['category:id,name,slug', 'author:id,name'])
            ->where('slug', $slug)
            ->firstOrFail();

        $related = collect();

        if ($post->category_id) {
            $related = Post::live()
                ->with(['category:id,name,slug', 'author:id,name'])
                ->where('id', '!=', $post->id)
                ->where('category_id', $post->category_id)
                ->take(3)
                ->get();
        }

        if ($related->count() < 3) {
            $excludeIds = $related->pluck('id')->push($post->id)->all();
            $fallback = Post::live()
                ->with(['category:id,name,slug', 'author:id,name'])
                ->whereNotIn('id', $excludeIds)
                ->take(3 - $related->count())
                ->get();
            $related = $related->concat($fallback);
        }

        $site = SiteSetting::getAllCached();
        $canonical = $post->canonical_url ?: url('/insights/'.$post->slug);
        $ogImage = $post->featured_image_path ? url($post->featured_image_path) : asset('images/ndc/hero-boardroom.jpg');
        $publishedIso = ($post->published_at ?? $post->created_at)?->toIso8601String();
        $modifiedIso = $post->updated_at?->toIso8601String();
        $authorName = $post->author?->name ?? 'NDC Editorial Desk';

        $articleJsonLd = [
            '@context' => 'https://schema.org',
            '@type' => 'Article',
            'headline' => $post->title,
            'description' => $post->seo_description ?: $post->excerpt,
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
            'related' => $related->values(),
            'canonicalUrl' => $canonical,
        ])->withViewData([
            'seo' => [
                'title' => $post->seo_title ?: ($post->title.' | NDC Insights'),
                'description' => $post->seo_description ?: $post->excerpt,
                'image' => $ogImage,
                'type' => 'article',
                'canonical' => $canonical,
                'published_time' => $publishedIso,
                'modified_time' => $modifiedIso,
                'author' => $authorName,
                'jsonLd' => $articleJsonLd,
            ],
        ]);
    }
}
