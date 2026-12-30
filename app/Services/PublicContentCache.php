<?php

namespace App\Services;

use App\Models\CaseStudy;
use App\Models\Faq;
use App\Models\Post;
use App\Models\Service;
use App\Models\SiteSetting;
use App\Models\Testimonial;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;

class PublicContentCache
{
    private const SERVICES_KEY = 'ndc_public_services';

    private const CASE_STUDIES_KEY = 'ndc_public_case_studies';

    private const FAQS_KEY = 'ndc_public_faqs';

    private const TESTIMONIALS_KEY = 'ndc_public_testimonials';

    private const LATEST_POSTS_KEY = 'ndc_public_latest_posts';

    public static function services(): array
    {
        try {
            if (! Schema::hasTable('services')) {
                return [];
            }

            return Cache::remember(self::SERVICES_KEY, now()->addHours(12), function () {
                return Service::active()->get()->toArray();
            });
        } catch (\Throwable) {
            return [];
        }
    }

    public static function caseStudies(): array
    {
        try {
            if (! Schema::hasTable('case_studies')) {
                return [];
            }

            return Cache::remember(self::CASE_STUDIES_KEY, now()->addHours(12), function () {
                return CaseStudy::published()->get()->toArray();
            });
        } catch (\Throwable) {
            return [];
        }
    }

    public static function faqs(): array
    {
        try {
            if (! Schema::hasTable('faqs')) {
                return [];
            }

            return Cache::remember(self::FAQS_KEY, now()->addHours(12), function () {
                return Faq::published()->get()->toArray();
            });
        } catch (\Throwable) {
            return [];
        }
    }

    public static function testimonials(): array
    {
        try {
            if (! Schema::hasTable('testimonials')) {
                return [];
            }

            return Cache::remember(self::TESTIMONIALS_KEY, now()->addHours(12), function () {
                return Testimonial::approvedPublic()->get()->toArray();
            });
        } catch (\Throwable) {
            return [];
        }
    }

    public static function latestPosts(int $limit = 3): array
    {
        try {
            if (! Schema::hasTable('posts')) {
                return [];
            }

            return Cache::remember(self::LATEST_POSTS_KEY, now()->addMinutes(5), function () use ($limit) {
                return Post::live()
                    ->with(['category:id,name,slug', 'author:id,name'])
                    ->take($limit)
                    ->get()
                    ->toArray();
            });
        } catch (\Throwable) {
            return [];
        }
    }

    public static function clear(): void
    {
        Cache::forget(self::SERVICES_KEY);
        Cache::forget(self::CASE_STUDIES_KEY);
        Cache::forget(self::FAQS_KEY);
        Cache::forget(self::TESTIMONIALS_KEY);
        Cache::forget(self::LATEST_POSTS_KEY);
        Cache::put('ndc_sitemap_version', ((int) Cache::get('ndc_sitemap_version', 1)) + 1, now()->addDays(30));
        SiteSetting::clearCache();
    }
}
