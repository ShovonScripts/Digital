<?php

namespace App\Services;

use App\Models\CaseStudy;
use App\Models\Faq;
use App\Models\Service;
use App\Models\SiteSetting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;

class PublicContentCache
{
    private const SERVICES_KEY = 'ndc_public_services';
    private const CASE_STUDIES_KEY = 'ndc_public_case_studies';
    private const FAQS_KEY = 'ndc_public_faqs';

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

    public static function clear(): void
    {
        Cache::forget(self::SERVICES_KEY);
        Cache::forget(self::CASE_STUDIES_KEY);
        Cache::forget(self::FAQS_KEY);
        SiteSetting::clearCache();
    }
}
