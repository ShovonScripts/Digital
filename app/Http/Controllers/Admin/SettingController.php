<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\SiteSetting;
use App\Services\PublicContentCache;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    private const GROUP_MAP = [
        'company_name' => 'identity',
        'short_name' => 'identity',
        'company_number' => 'identity',
        'registration_jurisdiction' => 'identity',
        'office_address' => 'contact',
        'contact_email' => 'contact',
        'whatsapp_number' => 'contact',
        'whatsapp_link' => 'contact',
        'business_hours' => 'contact',
        'availability_label' => 'operations',
        'hero_headline_prefix' => 'homepage',
        'hero_headline_emphasis' => 'homepage',
        'hero_headline_suffix' => 'homepage',
        'hero_subcopy' => 'homepage',
        'hero_cta_label' => 'homepage',
        'mandate_heading' => 'homepage',
        'mandate_subcopy' => 'homepage',
        'closing_heading' => 'homepage',
        'closing_subcopy' => 'homepage',
        'homepage_work_limit' => 'homepage',
        'homepage_show_testimonials' => 'homepage',
        'homepage_show_insights' => 'homepage',
        'default_seo_title' => 'seo',
        'default_seo_description' => 'seo',
        'ga4_measurement_id' => 'seo',
        'youtube_url' => 'social',
        'linkedin_url' => 'social',
        'x_url' => 'social',
        'instagram_url' => 'social',
        'showreel_url' => 'media',
        'footer_summary' => 'footer',
        'nav_show_insights' => 'navigation',
        'nav_cta_label' => 'navigation',
    ];

    public function index(): Response
    {
        return Inertia::render('Admin/Settings', [
            'settings' => SiteSetting::getAllCached(),
        ])->withViewData([
            'seo' => ['title' => 'Site Settings | NDC Admin'],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $allowedKeys = array_keys(SiteSetting::defaults());

        $validated = $request->validate([
            'settings' => ['required', 'array'],
            'settings.company_name' => ['required', 'string', 'max:180'],
            'settings.short_name' => ['required', 'string', 'max:120'],
            'settings.company_number' => ['required', 'string', 'max:40'],
            'settings.registration_jurisdiction' => ['required', 'string', 'max:120'],
            'settings.office_address' => ['required', 'string', 'max:300'],
            'settings.contact_email' => ['required', 'email', 'max:180'],
            'settings.whatsapp_number' => ['required', 'string', 'max:40'],
            'settings.whatsapp_link' => ['required', 'url:http,https', 'max:255'],
            'settings.business_hours' => ['required', 'string', 'max:160'],
            'settings.availability_label' => ['required', 'string', 'max:120'],

            // Homepage content & featured sections
            'settings.hero_headline_prefix' => ['sometimes', 'required', 'string', 'max:60'],
            'settings.hero_headline_emphasis' => ['sometimes', 'required', 'string', 'max:60'],
            'settings.hero_headline_suffix' => ['sometimes', 'required', 'string', 'max:140'],
            'settings.hero_subcopy' => ['sometimes', 'required', 'string', 'max:420'],
            'settings.hero_cta_label' => ['sometimes', 'required', 'string', 'max:60'],
            'settings.mandate_heading' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.mandate_subcopy' => ['sometimes', 'required', 'string', 'max:420'],
            'settings.closing_heading' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.closing_subcopy' => ['sometimes', 'required', 'string', 'max:420'],
            'settings.homepage_work_limit' => ['sometimes', 'required', 'integer', 'min:2', 'max:6'],
            'settings.homepage_show_testimonials' => ['sometimes', 'in:0,1'],
            'settings.homepage_show_insights' => ['sometimes', 'in:0,1'],

            // SEO & External Analytics
            'settings.default_seo_title' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.default_seo_description' => ['sometimes', 'required', 'string', 'max:320'],
            'settings.ga4_measurement_id' => ['sometimes', 'nullable', 'string', 'max:30', 'regex:/^G-[A-Z0-9]{4,20}$/'],

            // Social, Media, Footer & Navigation
            'settings.youtube_url' => ['nullable', 'url:http,https', 'max:255'],
            'settings.linkedin_url' => ['sometimes', 'nullable', 'url:http,https', 'max:255'],
            'settings.x_url' => ['sometimes', 'nullable', 'url:http,https', 'max:255'],
            'settings.instagram_url' => ['sometimes', 'nullable', 'url:http,https', 'max:255'],
            'settings.showreel_url' => ['nullable', 'url:http,https', 'max:255'],
            'settings.footer_summary' => ['sometimes', 'required', 'string', 'max:360'],
            'settings.nav_show_insights' => ['sometimes', 'in:0,1'],
            'settings.nav_cta_label' => ['sometimes', 'required', 'string', 'max:60'],
        ], [
            'settings.ga4_measurement_id.regex' => 'GA4 Measurement ID must match the format G-XXXXXXXXXX.',
        ]);

        DB::transaction(function () use ($allowedKeys, $validated) {
            $now = now();
            $rows = [];

            foreach ($allowedKeys as $key) {
                if (array_key_exists($key, $validated['settings'])) {
                    $rows[] = [
                        'key' => $key,
                        'value' => (string) ($validated['settings'][$key] ?? ''),
                        'group' => self::GROUP_MAP[$key] ?? 'site',
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }
            }

            if ($rows !== []) {
                SiteSetting::upsert($rows, ['key'], ['value', 'group', 'updated_at']);
            }

            AuditLog::record('settings.updated', null, ['keys' => array_keys($validated['settings'])]);
        });

        PublicContentCache::forgetSettings();

        return back()->with('success', 'Global site settings updated.');
    }
}
