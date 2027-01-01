<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\SiteSetting;
use App\Services\ImageOptimizer;
use App\Services\PublicContentCache;
use App\Services\TelegramNotifier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    public const MEDIA_SLOTS = [
        'logo_path' => 'uploads/site',
        'favicon_path' => 'uploads/site',
        'hero_image_path' => 'uploads/site',
        'about_hero_image_path' => 'uploads/site',
        'default_og_image_path' => 'uploads/site',
    ];

    private const MEDIA_DEFAULTS = [
        'logo_path' => '',
        'favicon_path' => '',
        'hero_image_path' => '/images/ndc/hero-boardroom.webp',
        'about_hero_image_path' => '/images/ndc/hero-boardroom.webp',
        'default_og_image_path' => '',
    ];

    private const GROUP_MAP = [
        'company_name' => 'identity',
        'short_name' => 'identity',
        'brand_wordmark' => 'identity',
        'brand_subtitle' => 'identity',
        'company_number' => 'identity',
        'registration_jurisdiction' => 'identity',
        'vat_number' => 'identity',
        'ico_registration_number' => 'identity',
        'companies_house_url' => 'identity',
        'office_address' => 'contact',
        'contact_email' => 'contact',
        'whatsapp_number' => 'contact',
        'whatsapp_link' => 'contact',
        'business_hours' => 'contact',
        'availability_label' => 'operations',
        'logo_path' => 'branding',
        'favicon_path' => 'branding',
        'hero_image_path' => 'branding',
        'about_hero_image_path' => 'branding',
        'default_og_image_path' => 'branding',
        'theme_color_obsidian' => 'branding',
        'theme_color_forest' => 'branding',
        'theme_color_forest_deep' => 'branding',
        'theme_color_brass' => 'branding',
        'theme_color_brass_soft' => 'branding',
        'hero_location_label' => 'homepage',
        'hero_headline_prefix' => 'homepage',
        'hero_headline_emphasis' => 'homepage',
        'hero_headline_suffix' => 'homepage',
        'hero_subcopy' => 'homepage',
        'hero_cta_label' => 'homepage',
        'hero_secondary_cta_label' => 'homepage',
        'hero_glass_title' => 'homepage',
        'hero_glass_subtitle' => 'homepage',
        'hero_showcase_label' => 'homepage',
        'hero_proof_items_json' => 'homepage',
        'mandate_eyebrow' => 'homepage',
        'mandate_heading' => 'homepage',
        'mandate_subcopy' => 'homepage',
        'mandate_fragmented_heading' => 'homepage',
        'mandate_fragmented_bullets' => 'homepage',
        'mandate_ndc_heading' => 'homepage',
        'mandate_ndc_bullets' => 'homepage',
        'disciplines_eyebrow' => 'homepage',
        'disciplines_heading' => 'homepage',
        'disciplines_link_label' => 'homepage',
        'work_eyebrow' => 'homepage',
        'work_heading' => 'homepage',
        'work_subcopy' => 'homepage',
        'work_link_label' => 'homepage',
        'process_eyebrow' => 'homepage',
        'process_heading' => 'homepage',
        'process_link_label' => 'homepage',
        'models_eyebrow' => 'homepage',
        'models_heading' => 'homepage',
        'models_subcopy' => 'homepage',
        'testimonials_eyebrow' => 'homepage',
        'testimonials_heading' => 'homepage',
        'insights_eyebrow' => 'homepage',
        'insights_heading' => 'homepage',
        'insights_link_label' => 'homepage',
        'closing_eyebrow' => 'homepage',
        'closing_heading' => 'homepage',
        'closing_subcopy' => 'homepage',
        'homepage_work_limit' => 'homepage',
        'homepage_show_testimonials' => 'homepage',
        'homepage_show_insights' => 'homepage',
        'capabilities_hero_eyebrow' => 'subpages',
        'capabilities_hero_title' => 'subpages',
        'capabilities_hero_subtitle' => 'subpages',
        'work_hero_eyebrow' => 'subpages',
        'work_hero_title' => 'subpages',
        'work_hero_subtitle' => 'subpages',
        'work_cta_title' => 'subpages',
        'work_cta_subtitle' => 'subpages',
        'insights_hero_eyebrow' => 'subpages',
        'insights_hero_title' => 'subpages',
        'insights_hero_subtitle' => 'subpages',
        'insights_empty_title' => 'subpages',
        'insights_empty_subtitle' => 'subpages',
        'insights_callout_eyebrow' => 'subpages',
        'insights_callout_title' => 'subpages',
        'insights_callout_subtitle' => 'subpages',
        'process_hero_eyebrow' => 'subpages',
        'process_hero_title' => 'subpages',
        'process_hero_subtitle' => 'subpages',
        'process_cta_title' => 'subpages',
        'process_cta_subtitle' => 'subpages',
        'process_cta_label' => 'subpages',
        'about_hero_eyebrow' => 'subpages',
        'about_hero_title' => 'subpages',
        'about_hero_subtitle' => 'subpages',
        'about_governance_eyebrow' => 'subpages',
        'about_governance_heading' => 'subpages',
        'about_gov_card1_title' => 'subpages',
        'about_gov_card2_title' => 'subpages',
        'about_gov_card2_body' => 'subpages',
        'about_gov_card3_title' => 'subpages',
        'about_gov_card3_body' => 'subpages',
        'about_faq_eyebrow' => 'subpages',
        'about_faq_heading' => 'subpages',
        'about_faq_subtitle' => 'subpages',
        'audit_hero_eyebrow' => 'subpages',
        'audit_hero_title' => 'subpages',
        'audit_hero_subtitle' => 'subpages',
        'audit_next_heading' => 'subpages',
        'audit_next_steps' => 'subpages',
        'audit_business_stages' => 'subpages',
        'audit_budget_tiers' => 'subpages',
        'audit_timelines' => 'subpages',
        'default_seo_title' => 'seo',
        'default_seo_description' => 'seo',
        'seo_capabilities_title' => 'seo',
        'seo_capabilities_description' => 'seo',
        'seo_work_title' => 'seo',
        'seo_work_description' => 'seo',
        'seo_insights_title' => 'seo',
        'seo_insights_description' => 'seo',
        'seo_process_title' => 'seo',
        'seo_process_description' => 'seo',
        'seo_about_title' => 'seo',
        'seo_about_description' => 'seo',
        'seo_audit_title' => 'seo',
        'seo_audit_description' => 'seo',
        'ga4_measurement_id' => 'seo',
        'youtube_url' => 'social',
        'linkedin_url' => 'social',
        'x_url' => 'social',
        'instagram_url' => 'social',
        'showreel_url' => 'media',
        'footer_summary' => 'footer',
        'footer_firm_heading' => 'footer',
        'footer_governance_heading' => 'footer',
        'footer_contact_heading' => 'footer',
        'footer_copyright_suffix' => 'footer',
        'nav_show_insights' => 'navigation',
        'nav_cta_label' => 'navigation',
        'nav_whatsapp_label' => 'navigation',
        'nav_links_json' => 'navigation',
        'email_client_subject' => 'emails',
        'email_client_heading' => 'emails',
        'email_client_intro' => 'emails',
        'email_admin_subject' => 'emails',
        'email_reset_subject' => 'emails',
    ];

    public function index(): Response
    {
        return Inertia::render('Admin/Settings', [
            'settings' => SiteSetting::getAllCached(),
            'telegram' => TelegramNotifier::publicConfig(),
        ])->withViewData([
            'seo' => ['title' => 'Site Settings | NDC Admin'],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $allowedKeys = array_keys(SiteSetting::defaults());
        $hexRule = ['sometimes', 'required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'];

        $validated = $request->validate([
            'settings' => ['required', 'array'],
            'settings.company_name' => ['required', 'string', 'max:180'],
            'settings.short_name' => ['required', 'string', 'max:120'],
            'settings.brand_wordmark' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.brand_subtitle' => ['sometimes', 'nullable', 'string', 'max:80'],
            'settings.company_number' => ['required', 'string', 'max:40'],
            'settings.registration_jurisdiction' => ['required', 'string', 'max:120'],
            'settings.vat_number' => ['sometimes', 'nullable', 'string', 'max:40'],
            'settings.ico_registration_number' => ['sometimes', 'nullable', 'string', 'max:40'],
            'settings.companies_house_url' => ['sometimes', 'nullable', 'url:http,https', 'max:255'],
            'settings.office_address' => ['required', 'string', 'max:300'],
            'settings.contact_email' => ['required', 'email', 'max:180'],
            'settings.whatsapp_number' => ['required', 'string', 'max:40'],
            'settings.whatsapp_link' => ['required', 'url:http,https', 'max:255'],
            'settings.business_hours' => ['required', 'string', 'max:160'],
            'settings.availability_label' => ['required', 'string', 'max:120'],

            // Branding colors (media slots updated only via dedicated uploadMedia / removeMedia endpoints)
            'settings.theme_color_obsidian' => $hexRule,
            'settings.theme_color_forest' => $hexRule,
            'settings.theme_color_forest_deep' => $hexRule,
            'settings.theme_color_brass' => $hexRule,
            'settings.theme_color_brass_soft' => $hexRule,

            // Homepage content & featured sections
            'settings.hero_location_label' => ['sometimes', 'required', 'string', 'max:100'],
            'settings.hero_headline_prefix' => ['sometimes', 'required', 'string', 'max:60'],
            'settings.hero_headline_emphasis' => ['sometimes', 'required', 'string', 'max:60'],
            'settings.hero_headline_suffix' => ['sometimes', 'required', 'string', 'max:140'],
            'settings.hero_subcopy' => ['sometimes', 'required', 'string', 'max:420'],
            'settings.hero_cta_label' => ['sometimes', 'required', 'string', 'max:60'],
            'settings.hero_secondary_cta_label' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.hero_glass_title' => ['sometimes', 'required', 'string', 'max:120'],
            'settings.hero_glass_subtitle' => ['sometimes', 'required', 'string', 'max:160'],
            'settings.hero_showcase_label' => ['sometimes', 'required', 'string', 'max:60'],
            'settings.hero_proof_items_json' => ['sometimes', 'required', 'string', 'max:1500'],
            'settings.mandate_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.mandate_heading' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.mandate_subcopy' => ['sometimes', 'required', 'string', 'max:420'],
            'settings.mandate_fragmented_heading' => ['sometimes', 'required', 'string', 'max:100'],
            'settings.mandate_fragmented_bullets' => ['sometimes', 'required', 'string', 'max:1200'],
            'settings.mandate_ndc_heading' => ['sometimes', 'required', 'string', 'max:100'],
            'settings.mandate_ndc_bullets' => ['sometimes', 'required', 'string', 'max:1200'],
            'settings.disciplines_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.disciplines_heading' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.disciplines_link_label' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.work_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.work_heading' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.work_subcopy' => ['sometimes', 'required', 'string', 'max:320'],
            'settings.work_link_label' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.process_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.process_heading' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.process_link_label' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.models_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.models_heading' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.models_subcopy' => ['sometimes', 'required', 'string', 'max:320'],
            'settings.testimonials_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.testimonials_heading' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.insights_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.insights_heading' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.insights_link_label' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.closing_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.closing_heading' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.closing_subcopy' => ['sometimes', 'required', 'string', 'max:420'],
            'settings.homepage_work_limit' => ['sometimes', 'required', 'integer', 'min:2', 'max:6'],
            'settings.homepage_show_testimonials' => ['sometimes', 'in:0,1'],
            'settings.homepage_show_insights' => ['sometimes', 'in:0,1'],

            // Subpage Copy & Audit Options
            'settings.capabilities_hero_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.capabilities_hero_title' => ['sometimes', 'required', 'string', 'max:220'],
            'settings.capabilities_hero_subtitle' => ['sometimes', 'required', 'string', 'max:420'],
            'settings.work_hero_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.work_hero_title' => ['sometimes', 'required', 'string', 'max:220'],
            'settings.work_hero_subtitle' => ['sometimes', 'required', 'string', 'max:420'],
            'settings.work_cta_title' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.work_cta_subtitle' => ['sometimes', 'required', 'string', 'max:360'],
            'settings.insights_hero_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.insights_hero_title' => ['sometimes', 'required', 'string', 'max:220'],
            'settings.insights_hero_subtitle' => ['sometimes', 'required', 'string', 'max:420'],
            'settings.insights_empty_title' => ['sometimes', 'required', 'string', 'max:160'],
            'settings.insights_empty_subtitle' => ['sometimes', 'required', 'string', 'max:420'],
            'settings.insights_callout_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.insights_callout_title' => ['sometimes', 'required', 'string', 'max:200'],
            'settings.insights_callout_subtitle' => ['sometimes', 'required', 'string', 'max:360'],
            'settings.process_hero_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.process_hero_title' => ['sometimes', 'required', 'string', 'max:220'],
            'settings.process_hero_subtitle' => ['sometimes', 'required', 'string', 'max:420'],
            'settings.process_cta_title' => ['sometimes', 'required', 'string', 'max:160'],
            'settings.process_cta_subtitle' => ['sometimes', 'required', 'string', 'max:360'],
            'settings.process_cta_label' => ['sometimes', 'required', 'string', 'max:60'],
            'settings.about_hero_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.about_hero_title' => ['sometimes', 'required', 'string', 'max:220'],
            'settings.about_hero_subtitle' => ['sometimes', 'required', 'string', 'max:500'],
            'settings.about_governance_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.about_governance_heading' => ['sometimes', 'required', 'string', 'max:200'],
            'settings.about_gov_card1_title' => ['sometimes', 'required', 'string', 'max:100'],
            'settings.about_gov_card2_title' => ['sometimes', 'required', 'string', 'max:100'],
            'settings.about_gov_card2_body' => ['sometimes', 'required', 'string', 'max:420'],
            'settings.about_gov_card3_title' => ['sometimes', 'required', 'string', 'max:100'],
            'settings.about_gov_card3_body' => ['sometimes', 'required', 'string', 'max:420'],
            'settings.about_faq_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.about_faq_heading' => ['sometimes', 'required', 'string', 'max:160'],
            'settings.about_faq_subtitle' => ['sometimes', 'required', 'string', 'max:360'],
            'settings.audit_hero_eyebrow' => ['sometimes', 'required', 'string', 'max:80'],
            'settings.audit_hero_title' => ['sometimes', 'required', 'string', 'max:200'],
            'settings.audit_hero_subtitle' => ['sometimes', 'required', 'string', 'max:420'],
            'settings.audit_next_heading' => ['sometimes', 'required', 'string', 'max:100'],
            'settings.audit_next_steps' => ['sometimes', 'required', 'string', 'max:1200'],
            'settings.audit_business_stages' => ['sometimes', 'required', 'string', 'max:1200'],
            'settings.audit_budget_tiers' => ['sometimes', 'required', 'string', 'max:1200'],
            'settings.audit_timelines' => ['sometimes', 'required', 'string', 'max:1200'],

            // SEO & External Analytics
            'settings.default_seo_title' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.default_seo_description' => ['sometimes', 'required', 'string', 'max:320'],
            'settings.seo_capabilities_title' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.seo_capabilities_description' => ['sometimes', 'required', 'string', 'max:320'],
            'settings.seo_work_title' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.seo_work_description' => ['sometimes', 'required', 'string', 'max:320'],
            'settings.seo_insights_title' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.seo_insights_description' => ['sometimes', 'required', 'string', 'max:320'],
            'settings.seo_process_title' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.seo_process_description' => ['sometimes', 'required', 'string', 'max:320'],
            'settings.seo_about_title' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.seo_about_description' => ['sometimes', 'required', 'string', 'max:320'],
            'settings.seo_audit_title' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.seo_audit_description' => ['sometimes', 'required', 'string', 'max:320'],
            'settings.ga4_measurement_id' => ['sometimes', 'nullable', 'string', 'max:30', 'regex:/^G-[A-Z0-9]{4,20}$/'],

            // Social, Media, Footer & Navigation
            'settings.youtube_url' => ['nullable', 'url:http,https', 'max:255'],
            'settings.linkedin_url' => ['sometimes', 'nullable', 'url:http,https', 'max:255'],
            'settings.x_url' => ['sometimes', 'nullable', 'url:http,https', 'max:255'],
            'settings.instagram_url' => ['sometimes', 'nullable', 'url:http,https', 'max:255'],
            'settings.showreel_url' => ['nullable', 'url:http,https', 'max:255'],
            'settings.footer_summary' => ['sometimes', 'required', 'string', 'max:360'],
            'settings.footer_firm_heading' => ['sometimes', 'required', 'string', 'max:60'],
            'settings.footer_governance_heading' => ['sometimes', 'required', 'string', 'max:60'],
            'settings.footer_contact_heading' => ['sometimes', 'required', 'string', 'max:60'],
            'settings.footer_copyright_suffix' => ['sometimes', 'required', 'string', 'max:120'],
            'settings.nav_show_insights' => ['sometimes', 'in:0,1'],
            'settings.nav_cta_label' => ['sometimes', 'required', 'string', 'max:60'],
            'settings.nav_whatsapp_label' => ['sometimes', 'required', 'string', 'max:60'],
            'settings.nav_links_json' => ['sometimes', 'required', 'string', 'max:3000'],

            // Email Copy Templates
            'settings.email_client_subject' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.email_client_heading' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.email_client_intro' => ['sometimes', 'required', 'string', 'max:600'],
            'settings.email_admin_subject' => ['sometimes', 'required', 'string', 'max:180'],
            'settings.email_reset_subject' => ['sometimes', 'required', 'string', 'max:180'],
        ], [
            'settings.ga4_measurement_id.regex' => 'GA4 Measurement ID must match the format G-XXXXXXXXXX.',
            'settings.theme_color_obsidian.regex' => 'Color must be a 6-digit hex code like #0E1116.',
            'settings.theme_color_forest.regex' => 'Color must be a 6-digit hex code like #12352C.',
            'settings.theme_color_forest_deep.regex' => 'Color must be a 6-digit hex code like #0D2821.',
            'settings.theme_color_brass.regex' => 'Color must be a 6-digit hex code like #C6923A.',
            'settings.theme_color_brass_soft.regex' => 'Color must be a 6-digit hex code like #D9AC5B.',
        ]);

        // Sanitize structured JSON settings (strict URL allowlist on nav links)
        $payload = $validated['settings'];
        if (array_key_exists('nav_links_json', $payload)) {
            $payload['nav_links_json'] = $this->validateNavLinksJson($payload['nav_links_json']);
        }
        if (array_key_exists('hero_proof_items_json', $payload)) {
            $payload['hero_proof_items_json'] = $this->validateProofItemsJson($payload['hero_proof_items_json']);
        }

        // Prevent arbitrary path injection into media slots via the text PATCH endpoint
        foreach (array_keys(self::MEDIA_SLOTS) as $mediaKey) {
            unset($payload[$mediaKey]);
        }

        DB::transaction(function () use ($allowedKeys, $payload) {
            $now = now();
            $rows = [];

            foreach ($allowedKeys as $key) {
                if (array_key_exists($key, $payload)) {
                    $rows[] = [
                        'key' => $key,
                        'value' => (string) ($payload[$key] ?? ''),
                        'group' => self::GROUP_MAP[$key] ?? 'site',
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }
            }

            if ($rows !== []) {
                SiteSetting::upsert($rows, ['key'], ['value', 'group', 'updated_at']);
            }

            AuditLog::record('settings.updated', null, ['keys' => array_keys($payload)]);
        });

        PublicContentCache::forgetSettings();

        return back()->with('success', 'Global site settings updated.');
    }

    public function uploadMedia(Request $request): RedirectResponse
    {
        $request->validate([
            'slot' => ['required', 'string', Rule::in(array_keys(self::MEDIA_SLOTS))],
        ]);

        $slot = (string) $request->input('slot');

        if ($slot === 'favicon_path') {
            $request->validate([
                'file' => ['required', 'file', 'mimes:png,webp,ico', 'mimetypes:image/png,image/webp,image/x-icon,image/vnd.microsoft.icon', 'max:512'],
            ], [
                'file.mimes' => 'Favicon must be a PNG, WebP, or ICO file (SVG uploads are disabled for security).',
                'file.mimetypes' => 'Favicon must be a valid PNG, WebP, or ICO file.',
            ]);
        } else {
            $request->validate([
                'file' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'mimetypes:image/jpeg,image/png,image/webp', 'max:4096'],
            ]);
        }

        $file = $request->file('file');
        $newPath = null;
        $newRelative = null;
        $oldRelativeToDelete = null;

        $current = SiteSetting::where('key', $slot)->value('value');
        if (is_string($current) && preg_match('#^/storage/uploads/site/[A-Za-z0-9_-]+\.(webp|ico)$#', $current)) {
            $oldRelativeToDelete = Str::after($current, '/storage/');
        }

        try {
            if ($slot === 'favicon_path' && strtolower((string) $file->getClientOriginalExtension()) === 'ico') {
                $bytes = @file_get_contents($file->getRealPath());
                if ($bytes === false || strlen($bytes) < 6 || substr($bytes, 0, 4) !== "\x00\x00\x01\x00") {
                    throw ValidationException::withMessages([
                        'file' => 'The uploaded ICO file header is invalid.',
                    ]);
                }
                if (strlen($bytes) > 102400) {
                    throw ValidationException::withMessages([
                        'file' => 'ICO favicon must be 100 KB or smaller.',
                    ]);
                }
                $newRelative = 'uploads/site/'.Str::ulid().'.ico';
                Storage::disk('public')->put($newRelative, $bytes);
                $newPath = '/storage/'.$newRelative;
            } else {
                $maxWidth = match ($slot) {
                    'favicon_path' => 256,
                    'logo_path' => 600,
                    'default_og_image_path' => 1200,
                    default => 1600,
                };
                $newPath = ImageOptimizer::storeOptimized(
                    $file,
                    'uploads/site',
                    maxWidth: $maxWidth,
                    deferVariants: false,
                    errorKey: 'file'
                );
                $newRelative = Str::after($newPath, '/storage/');
            }

            DB::transaction(function () use ($slot, $newPath) {
                SiteSetting::updateOrCreate(
                    ['key' => $slot],
                    ['value' => $newPath, 'group' => 'branding']
                );
                AuditLog::record('settings.media_uploaded', null, ['slot' => $slot]);
            });
        } catch (\Throwable $e) {
            if ($newRelative) {
                ImageOptimizer::deleteWithVariants($newRelative);
            }
            throw $e;
        }

        if ($oldRelativeToDelete && $oldRelativeToDelete !== $newRelative) {
            ImageOptimizer::deleteWithVariants($oldRelativeToDelete);
        }

        PublicContentCache::forgetSettings();

        return back()->with('success', 'Brand media asset uploaded and live cache refreshed.');
    }

    public function removeMedia(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'slot' => ['required', 'string', Rule::in(array_keys(self::MEDIA_SLOTS))],
        ]);

        $slot = $validated['slot'];
        $current = SiteSetting::where('key', $slot)->value('value');
        $oldRelativeToDelete = null;
        if (is_string($current) && preg_match('#^/storage/uploads/site/[A-Za-z0-9_-]+\.(webp|ico)$#', $current)) {
            $oldRelativeToDelete = Str::after($current, '/storage/');
        }

        $fallback = self::MEDIA_DEFAULTS[$slot] ?? '';

        DB::transaction(function () use ($slot, $fallback) {
            SiteSetting::updateOrCreate(
                ['key' => $slot],
                ['value' => $fallback, 'group' => 'branding']
            );
            AuditLog::record('settings.media_reset', null, ['slot' => $slot]);
        });

        if ($oldRelativeToDelete) {
            ImageOptimizer::deleteWithVariants($oldRelativeToDelete);
        }

        PublicContentCache::forgetSettings();

        return back()->with('success', 'Brand media asset reset to default.');
    }

    public function updateTelegram(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'enabled' => ['required', 'boolean'],
            'bot_token' => ['nullable', 'string', 'max:120', 'regex:/^\d{6,15}:[A-Za-z0-9_-]{25,80}$/'],
            'clear_token' => ['nullable', 'boolean'],
            'chat_id' => ['nullable', 'string', 'max:40', 'regex:/^(-?\d{5,20}|@[A-Za-z0-9_]{5,32})$/'],
            'notify_new_visitor' => ['required', 'boolean'],
            'notify_page_activity' => ['required', 'boolean'],
            'notify_leads' => ['required', 'boolean'],
            'notify_admin_logins' => ['required', 'boolean'],
            'notify_daily_digest' => ['required', 'boolean'],
            'include_ip' => ['required', 'boolean'],
            'visit_cooldown_minutes' => ['required', 'integer', 'min:5', 'max:1440'],
            'activity_cooldown_minutes' => ['required', 'integer', 'min:1', 'max:120'],
            'daily_report_hour_utc' => ['required', 'integer', 'min:0', 'max:23'],
        ], [
            'bot_token.regex' => 'Invalid BotFather token format. Expected format: 123456789:ABCdefGHIjklMNOpqrsTUVwxyz...',
            'chat_id.regex' => 'Chat ID must be a numeric ID (e.g. 123456789 or -1001234567890) or public @channel_username.',
        ]);

        $now = now();
        $rows = [
            ['key' => 'telegram_enabled', 'value' => $validated['enabled'] ? '1' : '0'],
            ['key' => 'telegram_chat_id', 'value' => trim((string) ($validated['chat_id'] ?? ''))],
            ['key' => 'telegram_notify_new_visitor', 'value' => $validated['notify_new_visitor'] ? '1' : '0'],
            ['key' => 'telegram_notify_page_activity', 'value' => $validated['notify_page_activity'] ? '1' : '0'],
            ['key' => 'telegram_notify_leads', 'value' => $validated['notify_leads'] ? '1' : '0'],
            ['key' => 'telegram_notify_admin_logins', 'value' => $validated['notify_admin_logins'] ? '1' : '0'],
            ['key' => 'telegram_notify_daily_digest', 'value' => $validated['notify_daily_digest'] ? '1' : '0'],
            ['key' => 'telegram_include_ip', 'value' => $validated['include_ip'] ? '1' : '0'],
            ['key' => 'telegram_visit_cooldown_minutes', 'value' => (string) $validated['visit_cooldown_minutes']],
            ['key' => 'telegram_activity_cooldown_minutes', 'value' => (string) $validated['activity_cooldown_minutes']],
            ['key' => 'telegram_daily_report_hour_utc', 'value' => (string) $validated['daily_report_hour_utc']],
        ];

        $clearToken = (bool) ($validated['clear_token'] ?? false);
        $newToken = trim((string) ($validated['bot_token'] ?? ''));

        DB::transaction(function () use ($rows, $now, $clearToken, $newToken, $validated) {
            $upsertRows = array_map(fn (array $row) => [
                'key' => $row['key'],
                'value' => $row['value'],
                'group' => TelegramNotifier::GROUP,
                'created_at' => $now,
                'updated_at' => $now,
            ], $rows);

            if ($clearToken) {
                $upsertRows[] = [
                    'key' => 'telegram_bot_token',
                    'value' => '',
                    'group' => TelegramNotifier::GROUP,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            } elseif ($newToken !== '') {
                $upsertRows[] = [
                    'key' => 'telegram_bot_token',
                    'value' => Crypt::encryptString($newToken),
                    'group' => TelegramNotifier::GROUP,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            SiteSetting::upsert($upsertRows, ['key'], ['value', 'group', 'updated_at']);

            // Never record raw bot tokens in audit logs
            AuditLog::record('settings.telegram_updated', null, [
                'enabled' => (bool) $validated['enabled'],
                'token_changed' => $newToken !== '' || $clearToken,
                'chat_id_set' => trim((string) ($validated['chat_id'] ?? '')) !== '',
            ]);
        });

        TelegramNotifier::clearCache();

        return back()->with('success', 'Telegram reporting settings saved securely.');
    }

    public function testTelegram(TelegramNotifier $notifier): RedirectResponse
    {
        $result = $notifier->sendTestMessage();
        AuditLog::record('settings.telegram_tested', null, ['ok' => $result['ok']]);

        if (! $result['ok']) {
            return back()->with('error', (string) ($result['error'] ?? 'Could not send Telegram test message.'));
        }

        return back()->with('success', 'Test message delivered! Check your Telegram chat.');
    }

    public function sendTelegramDailyReport(TelegramNotifier $notifier): RedirectResponse
    {
        $result = $notifier->sendDailyReport(24);
        AuditLog::record('settings.telegram_report_sent', null, ['ok' => $result['ok']]);

        if (! $result['ok']) {
            return back()->with('error', (string) ($result['error'] ?? 'Could not send Telegram activity report.'));
        }

        return back()->with('success', '24-hour website activity report sent to Telegram.');
    }

    private function validateNavLinksJson(string $raw): string
    {
        $decoded = json_decode($raw, true);
        if (! is_array($decoded) || $decoded === [] || count($decoded) > 8) {
            throw ValidationException::withMessages([
                'settings.nav_links_json' => 'Navigation links must be a JSON list with 1 to 8 items.',
            ]);
        }

        $clean = [];
        foreach ($decoded as $item) {
            if (! is_array($item)) {
                throw ValidationException::withMessages([
                    'settings.nav_links_json' => 'Each navigation link must be an object with label and href.',
                ]);
            }
            $label = trim((string) ($item['label'] ?? ''));
            $href = trim((string) ($item['href'] ?? ''));

            if ($label === '' || mb_strlen($label) > 40) {
                throw ValidationException::withMessages([
                    'settings.nav_links_json' => 'Each navigation label must be between 1 and 40 characters.',
                ]);
            }

            $isSafeRelative = str_starts_with($href, '/') && ! str_starts_with($href, '//');
            $isSafeAbsolute = (bool) preg_match('#^https?://#i', $href) && filter_var($href, FILTER_VALIDATE_URL) !== false;
            if (! $isSafeRelative && ! $isSafeAbsolute) {
                throw ValidationException::withMessages([
                    'settings.nav_links_json' => "Navigation URL \"{$href}\" must be a relative path (e.g. /work) or an http/https URL.",
                ]);
            }

            $clean[] = ['label' => $label, 'href' => $href];
        }

        return (string) json_encode($clean, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    private function validateProofItemsJson(string $raw): string
    {
        $decoded = json_decode($raw, true);
        if (! is_array($decoded) || count($decoded) < 1 || count($decoded) > 4) {
            throw ValidationException::withMessages([
                'settings.hero_proof_items_json' => 'Hero proof items must be a JSON list with 1 to 4 entries.',
            ]);
        }

        $clean = [];
        foreach ($decoded as $item) {
            if (! is_array($item)) {
                throw ValidationException::withMessages([
                    'settings.hero_proof_items_json' => 'Each hero proof item must have value and label fields.',
                ]);
            }
            $value = trim((string) ($item['value'] ?? ''));
            $label = trim((string) ($item['label'] ?? ''));
            if ($value === '' || $label === '' || mb_strlen($value) > 40 || mb_strlen($label) > 60) {
                throw ValidationException::withMessages([
                    'settings.hero_proof_items_json' => 'Each proof item requires a value (max 40 chars) and label (max 60 chars).',
                ]);
            }
            $clean[] = ['value' => $value, 'label' => $label];
        }

        return (string) json_encode($clean, JSON_UNESCAPED_UNICODE);
    }
}
