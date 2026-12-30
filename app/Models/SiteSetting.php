<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;

class SiteSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'key',
        'value',
        'group',
    ];

    public const CACHE_KEY = 'ndc_site_settings';

    private const OPTIONAL_KEYS = [
        'youtube_url',
        'linkedin_url',
        'x_url',
        'instagram_url',
        'showreel_url',
        'ga4_measurement_id',
        'homepage_show_testimonials',
        'homepage_show_insights',
        'nav_show_insights',
    ];

    public static function defaults(): array
    {
        return [
            // Identity & Contact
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

            // Homepage Content & Featured Controls
            'hero_headline_prefix' => 'Strategy',
            'hero_headline_emphasis' => 'first.',
            'hero_headline_suffix' => 'Everything digital, built in-house.',
            'hero_subcopy' => 'Nasir Digital Consultancy diagnoses what holds your business back — then unites dedicated video editors, graphic designers, software engineers, and marketers under one accountable UK-registered firm.',
            'hero_cta_label' => 'Book Strategy Audit',
            'mandate_heading' => 'Five disconnected vendors create drag. One consultancy creates leverage.',
            'mandate_subcopy' => 'When a strategist, video editor, graphic designer, web developer, and ad buyer work in silos, leadership absorbs the coordination tax. NDC governs every craft from one written diagnosis.',
            'closing_heading' => 'Ready for one accountable partner to diagnose and build?',
            'closing_subcopy' => 'Submit a 90-second Strategy Audit brief. A senior consultant reviews your business beforehand and replies within one business day.',
            'homepage_work_limit' => '4',
            'homepage_show_testimonials' => '1',
            'homepage_show_insights' => '1',

            // SEO & External Analytics
            'default_seo_title' => 'Nasir Digital Consultancy (NDC) — Strategic Digital Consultancy & Integrated Execution',
            'default_seo_description' => 'UK-registered executive digital consultancy uniting business strategy, cinema-grade video production, brand design, web/app engineering, and full-funnel marketing under one roof.',
            'ga4_measurement_id' => '',

            // Social, Media, Footer & Navigation
            'youtube_url' => 'https://www.youtube.com/@Nasdigitalgrowth',
            'linkedin_url' => '',
            'x_url' => '',
            'instagram_url' => '',
            'showreel_url' => 'https://www.youtube.com/@Nasdigitalgrowth',
            'footer_summary' => 'Senior British consultancy uniting business diagnosis, cinema-grade video production, brand systems, web & mobile engineering, and full-funnel digital marketing.',
            'nav_show_insights' => '1',
            'nav_cta_label' => 'Book Strategy Audit',
        ];
    }

    public static function getAllCached(): array
    {
        try {
            if (! Schema::hasTable('site_settings')) {
                return static::defaults();
            }

            return Cache::remember(self::CACHE_KEY, now()->addHours(12), function () {
                $defaults = static::defaults();
                $stored = static::query()->pluck('value', 'key')->toArray();

                $merged = $defaults;
                foreach ($stored as $key => $val) {
                    if (in_array($key, self::OPTIONAL_KEYS, true)) {
                        $merged[$key] = (string) ($val ?? '');
                    } elseif ($val !== null && $val !== '') {
                        $merged[$key] = $val;
                    }
                }

                return $merged;
            });
        } catch (\Throwable) {
            return static::defaults();
        }
    }

    public static function clearCache(): void
    {
        Cache::forget(self::CACHE_KEY);
    }
}
