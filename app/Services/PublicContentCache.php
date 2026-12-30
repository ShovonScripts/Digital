<?php

namespace App\Services;

use App\Models\BlogCategory;
use App\Models\CaseStudy;
use App\Models\EngagementModel;
use App\Models\Faq;
use App\Models\LegalPage;
use App\Models\Post;
use App\Models\ProcessStage;
use App\Models\Service;
use App\Models\SiteSetting;
use App\Models\Testimonial;
use App\Models\WorkCategory;
use Illuminate\Contracts\Cache\LockProvider;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class PublicContentCache
{
    private static ?int $lastWarnedAt = null;

    public const TAG_SETTINGS = 'ndc_settings';

    public const TAG_SERVICES = 'ndc_services';

    public const TAG_WORK = 'ndc_work';

    public const TAG_FAQS = 'ndc_faqs';

    public const TAG_TESTIMONIALS = 'ndc_testimonials';

    public const TAG_POSTS = 'ndc_posts';

    public const TAG_SITEMAP = 'ndc_sitemap';

    public const TAG_CMS_CONTENT = 'ndc_cms_content';

    private const SERVICES_KEY = 'ndc_public_services';

    private const CASE_STUDIES_KEY = 'ndc_public_case_studies';

    private const WORK_CATEGORIES_KEY = 'ndc_public_work_categories';

    private const LEGAL_PAGES_KEY = 'ndc_public_legal_pages';

    private const PROCESS_STAGES_KEY = 'ndc_public_process_stages';

    private const ENGAGEMENT_MODELS_KEY = 'ndc_public_engagement_models';

    private const FAQS_KEY = 'ndc_public_faqs';

    private const FAQ_JSON_LD_KEY = 'ndc_public_faq_jsonld';

    private const TESTIMONIALS_KEY = 'ndc_public_testimonials';

    private const LATEST_POSTS_KEY = 'ndc_public_latest_posts';

    private const INSIGHT_TAGS_KEY = 'ndc_public_insight_tags';

    private const INSIGHT_CATEGORIES_KEY = 'ndc_public_insight_categories';

    private const WORK_VERSION_KEY = 'ndc_work_version';

    private const SITEMAP_VERSION_KEY = 'ndc_sitemap_version';

    private const POSTS_VERSION_KEY = 'ndc_posts_version';

    private const REQUEST_PREFIX = '_ndc_public_cache_';

    // [freshSeconds, staleGraceSeconds] — stampede-safe stale-while-revalidate windows
    private const STATIC_TTL = [43200, 86400]; // 12h fresh, 24h stale grace

    private const EDITORIAL_TTL = [300, 900]; // 5m fresh, 15m stale grace (scheduled-post safe)

    private const SITEMAP_TTL = [1800, 3600]; // 30m fresh, 60m stale grace

    private const LOCK_SECONDS = 10;

    private const LOCK_WAIT_SECONDS = 5;

    public static function settings(callable $loader, array $fallback): array
    {
        $result = self::rememberFlexible(
            self::TAG_SETTINGS,
            'site_settings',
            SiteSetting::CACHE_KEY,
            self::STATIC_TTL,
            $loader,
            $fallback
        );

        return is_array($result) ? $result : $fallback;
    }

    public static function services(): array
    {
        return self::rememberArray(self::TAG_SERVICES, 'services', self::SERVICES_KEY, self::STATIC_TTL, function () {
            return Service::active()->get()->toArray();
        });
    }

    private const CASE_STUDY_CARD_FIELDS = [
        'id',
        'slug',
        'title',
        'client_sector',
        'category',
        'disciplines',
        'summary',
        'metrics',
        'thumbnail_path',
        'video_url',
        'is_featured',
        'sort_order',
    ];

    public static function caseStudies(): array
    {
        return self::rememberArray(self::TAG_WORK, 'case_studies', self::CASE_STUDIES_KEY, self::STATIC_TTL, function () {
            return CaseStudy::published()->get()->toArray();
        });
    }

    public static function workCategories(): array
    {
        return self::rememberArray(self::TAG_WORK, 'work_categories', self::WORK_CATEGORIES_KEY, self::STATIC_TTL, function () {
            return WorkCategory::query()
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get(['id', 'slug', 'name', 'short_label', 'description', 'sort_order'])
                ->toArray();
        });
    }

    /**
     * Lean card projection derived from cached case studies (omits heavy detail narrative & SEO text).
     */
    public static function caseStudyCards(): array
    {
        $keep = array_flip(self::CASE_STUDY_CARD_FIELDS);

        return array_map(
            static fn (array $row): array => array_intersect_key($row, $keep),
            self::caseStudies()
        );
    }

    /**
     * Cache published case studies (with gallery images) by slug using atomic lock on miss.
     * Never negatively caches 404/unpublished slugs to prevent cache key flooding.
     */
    public static function caseStudyBySlug(string $slug): ?array
    {
        $version = Cache::supportsTags() ? 1 : self::version(self::WORK_VERSION_KEY);
        $cacheKey = 'ndc_public_cs_v'.$version.'_'.md5($slug);

        return self::rememberEntityWithLock(
            self::TAG_WORK,
            'case_studies',
            $cacheKey,
            self::STATIC_TTL[0],
            static function () use ($slug): ?array {
                $row = CaseStudy::published()->with('images')->where('slug', $slug)->first()?->toArray();
                if ($row === null) {
                    return null;
                }
                $row['thumbnail_variants'] = ImageOptimizer::existingVariantWidths($row['thumbnail_path'] ?? null);
                if (! empty($row['images']) && is_array($row['images'])) {
                    foreach ($row['images'] as $i => $img) {
                        $row['images'][$i]['variants'] = ImageOptimizer::existingVariantWidths($img['image_path'] ?? null);
                    }
                }

                return $row;
            }
        );
    }

    public static function faqs(): array
    {
        return self::rememberArray(self::TAG_FAQS, 'faqs', self::FAQS_KEY, self::STATIC_TTL, function () {
            return Faq::published()->get()->toArray();
        });
    }

    public static function faqJsonLd(): array
    {
        return self::rememberArray(self::TAG_FAQS, 'faqs', self::FAQ_JSON_LD_KEY, self::STATIC_TTL, function () {
            return [
                '@context' => 'https://schema.org',
                '@type' => 'FAQPage',
                'mainEntity' => collect(self::faqs())->map(fn (array $faq) => [
                    '@type' => 'Question',
                    'name' => $faq['question'],
                    'acceptedAnswer' => [
                        '@type' => 'Answer',
                        'text' => $faq['answer'],
                    ],
                ])->values()->all(),
            ];
        });
    }

    public static function testimonials(): array
    {
        return self::rememberArray(self::TAG_TESTIMONIALS, 'testimonials', self::TESTIMONIALS_KEY, self::STATIC_TTL, function () {
            return Testimonial::approvedPublic()->get()->toArray();
        });
    }

    public static function legalPages(): array
    {
        return self::rememberArray(self::TAG_CMS_CONTENT, 'legal_pages', self::LEGAL_PAGES_KEY, self::STATIC_TTL, function () {
            return LegalPage::query()->orderBy('id')->get()->toArray();
        });
    }

    public static function legalPageBySlug(string $slug): ?array
    {
        foreach (self::legalPages() as $page) {
            if (($page['slug'] ?? '') === $slug) {
                return $page;
            }
        }

        return null;
    }

    public static function processStages(): array
    {
        return self::rememberArray(self::TAG_CMS_CONTENT, 'process_stages', self::PROCESS_STAGES_KEY, self::STATIC_TTL, function () {
            return ProcessStage::active()->get()->toArray();
        });
    }

    public static function engagementModels(): array
    {
        return self::rememberArray(self::TAG_CMS_CONTENT, 'engagement_models', self::ENGAGEMENT_MODELS_KEY, self::STATIC_TTL, function () {
            return EngagementModel::active()->get()->toArray();
        });
    }

    public static function latestPosts(int $limit = 3): array
    {
        $limit = max(1, min(24, $limit));
        $version = Cache::supportsTags() ? 1 : self::version(self::POSTS_VERSION_KEY);
        $baseKey = $limit === 3 ? self::LATEST_POSTS_KEY : self::LATEST_POSTS_KEY."_{$limit}";
        $key = Cache::supportsTags() ? $baseKey : "{$baseKey}_v{$version}";

        return self::rememberArray(self::TAG_POSTS, 'posts', $key, self::EDITORIAL_TTL, function () use ($limit) {
            return Post::live()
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
                ->with(['category:id,name,slug', 'author:id,name'])
                ->take($limit)
                ->get()
                ->toArray();
        });
    }

    /**
     * Cache live article detail by slug using atomic lock on miss.
     * Draft, future-scheduled, and non-existent slugs are never negatively cached.
     */
    public static function postBySlug(string $slug): ?array
    {
        $version = Cache::supportsTags() ? 1 : self::version(self::POSTS_VERSION_KEY);
        $cacheKey = 'ndc_public_post_v'.$version.'_'.md5($slug);

        return self::rememberEntityWithLock(
            self::TAG_POSTS,
            'posts',
            $cacheKey,
            self::EDITORIAL_TTL[0],
            static function () use ($slug): ?array {
                $row = Post::live()
                    ->with(['category:id,name,slug', 'author:id,name'])
                    ->where('slug', $slug)
                    ->first()
                    ?->toArray();
                if ($row === null) {
                    return null;
                }
                $row['featured_image_variants'] = ImageOptimizer::existingVariantWidths($row['featured_image_path'] ?? null);

                return $row;
            }
        );
    }

    public static function relatedPosts(int $postId, ?int $categoryId, int $limit = 3): array
    {
        $version = Cache::supportsTags() ? 1 : self::version(self::POSTS_VERSION_KEY);
        $catKey = $categoryId ?? 0;
        $key = Cache::supportsTags()
            ? "ndc_public_related_posts_{$postId}_{$catKey}_{$limit}"
            : "ndc_public_related_posts_v{$version}_{$postId}_{$catKey}_{$limit}";

        return self::rememberArray(self::TAG_POSTS, 'posts', $key, self::EDITORIAL_TTL, function () use ($postId, $categoryId, $limit) {
            $query = Post::query()
                ->select([
                    'id',
                    'category_id',
                    'author_id',
                    'title',
                    'slug',
                    'excerpt',
                    'featured_image_path',
                    'published_at',
                    'created_at',
                    'reading_time_minutes',
                ])
                ->with(['category:id,name,slug', 'author:id,name'])
                ->where('id', '!=', $postId);

            if ($categoryId) {
                $query->orderByRaw('CASE WHEN category_id = ? THEN 0 ELSE 1 END', [$categoryId]);
            }

            return $query->live()->take($limit)->get()->toArray();
        });
    }

    public static function insightTags(int $limit = 24): array
    {
        $limit = max(1, min(100, $limit));
        $version = Cache::supportsTags() ? 1 : self::version(self::POSTS_VERSION_KEY);
        $baseKey = $limit === 24 ? self::INSIGHT_TAGS_KEY : self::INSIGHT_TAGS_KEY."_{$limit}";
        $key = Cache::supportsTags() ? $baseKey : "{$baseKey}_v{$version}";

        return self::rememberArray(self::TAG_POSTS, 'posts', $key, self::EDITORIAL_TTL, function () use ($limit) {
            return Post::live()
                ->whereNotNull('tags')
                ->pluck('tags')
                ->flatten()
                ->filter(fn ($item) => is_string($item) && trim($item) !== '')
                ->map(fn ($item) => trim($item))
                ->unique()
                ->sort()
                ->values()
                ->take($limit)
                ->all();
        });
    }

    public static function insightCategories(): array
    {
        $version = Cache::supportsTags() ? 1 : self::version(self::POSTS_VERSION_KEY);
        $key = Cache::supportsTags() ? self::INSIGHT_CATEGORIES_KEY : self::INSIGHT_CATEGORIES_KEY."_v{$version}";

        return self::rememberArray(self::TAG_POSTS, 'blog_categories', $key, self::EDITORIAL_TTL, function () {
            return BlogCategory::query()
                ->withCount(['posts' => fn ($q) => $q->live()])
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get(['id', 'name', 'slug', 'description'])
                ->toArray();
        });
    }

    public static function rememberSitemap(string $hostKey, callable $loader): string
    {
        $version = Cache::supportsTags() ? 1 : self::version(self::SITEMAP_VERSION_KEY);
        $key = "ndc_sitemap_xml_v{$version}_{$hostKey}";

        $result = self::rememberFlexible(
            self::TAG_SITEMAP,
            null,
            $key,
            self::SITEMAP_TTL,
            $loader,
            ''
        );

        return is_string($result) ? $result : '';
    }

    public static function forgetSettings(): void
    {
        self::forgetDomain(self::TAG_SETTINGS, [SiteSetting::CACHE_KEY]);
    }

    public static function forgetServices(): void
    {
        self::forgetDomain(self::TAG_SERVICES, [self::SERVICES_KEY]);
    }

    public static function forgetCaseStudies(): void
    {
        self::forgetDomain(self::TAG_WORK, [self::CASE_STUDIES_KEY, self::WORK_CATEGORIES_KEY], self::WORK_VERSION_KEY);
        self::forgetSitemap();
    }

    public static function forgetWorkCategories(): void
    {
        self::forgetDomain(self::TAG_WORK, [self::WORK_CATEGORIES_KEY], self::WORK_VERSION_KEY);
    }

    public static function forgetFaqs(): void
    {
        self::forgetDomain(self::TAG_FAQS, [self::FAQS_KEY, self::FAQ_JSON_LD_KEY]);
    }

    public static function forgetTestimonials(): void
    {
        self::forgetDomain(self::TAG_TESTIMONIALS, [self::TESTIMONIALS_KEY]);
    }

    public static function forgetPosts(): void
    {
        self::forgetDomain(self::TAG_POSTS, [], self::POSTS_VERSION_KEY);
        self::forgetSitemap();
    }

    public static function forgetBlogCategories(): void
    {
        self::forgetDomain(self::TAG_POSTS, [], self::POSTS_VERSION_KEY);
    }

    public static function forgetSitemap(): void
    {
        self::forgetDomain(self::TAG_SITEMAP, [], self::SITEMAP_VERSION_KEY);
    }

    public static function forgetCmsContent(): void
    {
        self::forgetDomain(self::TAG_CMS_CONTENT, [
            self::LEGAL_PAGES_KEY,
            self::PROCESS_STAGES_KEY,
            self::ENGAGEMENT_MODELS_KEY,
        ]);
        self::forgetSitemap();
    }

    public static function clear(): void
    {
        self::forgetSettings();
        self::forgetServices();
        self::forgetCaseStudies();
        self::forgetFaqs();
        self::forgetTestimonials();
        self::forgetPosts();
        self::forgetCmsContent();
        self::clearRequestMemoization();
    }

    private static function rememberArray(string $tag, string $table, string $key, array $ttlPair, callable $loader): array
    {
        $result = self::rememberFlexible($tag, $table, $key, $ttlPair, $loader, []);

        return is_array($result) ? $result : [];
    }

    private static function rememberFlexible(
        string $tag,
        ?string $table,
        string $key,
        array $ttlPair,
        callable $loader,
        mixed $fallback
    ): mixed {
        $reqKey = self::REQUEST_PREFIX.$key;

        if (app()->bound('request') && request()->attributes->has($reqKey)) {
            return request()->attributes->get($reqKey);
        }

        $store = self::storeForTag($tag);

        try {
            $guardedLoader = static function () use ($table, $loader) {
                if ($table !== null && ! Schema::hasTable($table)) {
                    throw new \RuntimeException("Table {$table} not available yet.");
                }

                return $loader();
            };

            // Fast path: 1 cache read on warm fresh hit; lock on cold miss; flexible SWR when stale
            $metaKey = "illuminate:cache:flexible:created:{$key}";
            $existing = $store->many([$key, $metaKey]);
            $cachedValue = $existing[$key] ?? null;
            $cachedAt = $existing[$metaKey] ?? null;

            if ($cachedValue === null || $cachedAt === null) {
                $resolved = self::fillWithLock("ndc_lock_{$key}", function () use ($store, $key, $metaKey, $ttlPair, $guardedLoader) {
                    $recheck = $store->many([$key, $metaKey]);
                    if (($recheck[$key] ?? null) !== null && ($recheck[$metaKey] ?? null) !== null) {
                        return $recheck[$key];
                    }

                    $value = $guardedLoader();
                    $store->putMany([
                        $key => $value,
                        $metaKey => now()->getTimestamp(),
                    ], $ttlPair[1]);

                    return $value;
                });
            } elseif (($cachedAt + $ttlPair[0]) > now()->getTimestamp()) {
                $resolved = $cachedValue;
            } else {
                $resolved = $store->flexible($key, $ttlPair, $guardedLoader, ['seconds' => self::LOCK_SECONDS]);
            }

            self::memoize($reqKey, $resolved);

            return $resolved;
        } catch (\Throwable $e) {
            self::warnCacheFallback('remember_flexible', $key, $e);

            return $fallback;
        }
    }

    private static function rememberEntityWithLock(
        string $tag,
        string $table,
        string $cacheKey,
        int $ttlSeconds,
        callable $loader
    ): ?array {
        $reqKey = self::REQUEST_PREFIX.$cacheKey;

        if (app()->bound('request')) {
            $memoized = request()->attributes->get($reqKey);
            if (is_array($memoized)) {
                return $memoized;
            }
        }

        $store = self::storeForTag($tag);

        try {
            $cached = $store->get($cacheKey);
            if (is_array($cached)) {
                self::memoize($reqKey, $cached);

                return $cached;
            }

            $data = self::fillWithLock("ndc_lock_{$cacheKey}", function () use ($store, $table, $cacheKey, $ttlSeconds, $loader): ?array {
                $recheck = $store->get($cacheKey);
                if (is_array($recheck)) {
                    return $recheck;
                }

                if (! Schema::hasTable($table)) {
                    return null;
                }

                $loaded = $loader();
                if ($loaded === null) {
                    return null;
                }

                $store->put($cacheKey, $loaded, $ttlSeconds);

                return $loaded;
            });

            if (is_array($data)) {
                self::memoize($reqKey, $data);
            }

            return $data;
        } catch (\Throwable $e) {
            self::warnCacheFallback('remember_entity', $cacheKey, $e);

            return null;
        }
    }

    private static function fillWithLock(string $lockName, callable $callback): mixed
    {
        $baseStore = Cache::store()->getStore();
        if (! $baseStore instanceof LockProvider) {
            return $callback();
        }

        try {
            return Cache::store()
                ->lock($lockName, self::LOCK_SECONDS)
                ->block(self::LOCK_WAIT_SECONDS, $callback);
        } catch (\Throwable $e) {
            self::warnCacheFallback('lock', $lockName, $e);

            return $callback();
        }
    }

    private static function warnCacheFallback(string $operation, string $key, \Throwable $e): void
    {
        $now = time();
        if (self::$lastWarnedAt === null || ($now - self::$lastWarnedAt) >= 300) {
            self::$lastWarnedAt = $now;
            Log::warning('cache.fallback', [
                'operation' => $operation,
                'key' => $key,
                'exception' => $e::class,
            ]);
        }
    }

    private static function forgetDomain(string $tag, array $keys, ?string $versionKey = null): void
    {
        if (Cache::supportsTags()) {
            Cache::tags([$tag])->flush();
        } else {
            $expanded = [];
            foreach ($keys as $key) {
                $expanded[] = $key;
                $expanded[] = "illuminate:cache:flexible:created:{$key}";
            }

            if ($expanded !== []) {
                Cache::deleteMultiple($expanded);
            }

            if ($versionKey !== null) {
                self::bumpVersion($versionKey);
            }
        }

        self::clearRequestMemoization($tag, $keys);
    }

    private static function storeForTag(string $tag)
    {
        return Cache::supportsTags() ? Cache::tags([$tag]) : Cache::store();
    }

    private static function version(string $versionKey): int
    {
        return (int) Cache::get($versionKey, 1);
    }

    private static function bumpVersion(string $versionKey): void
    {
        try {
            if (! Cache::has($versionKey)) {
                Cache::add($versionKey, 1, now()->addDays(30));
            }
            $incremented = Cache::increment($versionKey);
            if ($incremented === false) {
                Cache::put($versionKey, self::version($versionKey) + 1, now()->addDays(30));
            }
        } catch (\Throwable) {
            Cache::put($versionKey, self::version($versionKey) + 1, now()->addDays(30));
        }
    }

    private static function memoize(string $reqKey, mixed $value): void
    {
        if (app()->bound('request')) {
            request()->attributes->set($reqKey, $value);
        }
    }

    private static function clearRequestMemoization(?string $tag = null, array $keys = []): void
    {
        if (! app()->bound('request')) {
            return;
        }

        $attributes = request()->attributes;

        if ($tag === null) {
            foreach (array_keys($attributes->all()) as $attrKey) {
                if (str_starts_with($attrKey, self::REQUEST_PREFIX)) {
                    $attributes->remove($attrKey);
                }
            }

            return;
        }

        foreach ($keys as $key) {
            $attributes->remove(self::REQUEST_PREFIX.$key);
        }

        $dynamicPrefixes = match ($tag) {
            self::TAG_WORK => [self::REQUEST_PREFIX.'ndc_public_cs_'],
            self::TAG_POSTS => [
                self::REQUEST_PREFIX.self::LATEST_POSTS_KEY,
                self::REQUEST_PREFIX.self::INSIGHT_TAGS_KEY,
                self::REQUEST_PREFIX.self::INSIGHT_CATEGORIES_KEY,
                self::REQUEST_PREFIX.'ndc_public_post_',
                self::REQUEST_PREFIX.'ndc_public_related_posts_',
            ],
            self::TAG_SITEMAP => [self::REQUEST_PREFIX.'ndc_sitemap_xml_'],
            default => [],
        };

        if ($dynamicPrefixes === []) {
            return;
        }

        foreach (array_keys($attributes->all()) as $attrKey) {
            foreach ($dynamicPrefixes as $prefix) {
                if (str_starts_with($attrKey, $prefix)) {
                    $attributes->remove($attrKey);
                    break;
                }
            }
        }
    }
}
