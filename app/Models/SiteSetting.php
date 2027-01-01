<?php

namespace App\Models;

use App\Models\Concerns\InvalidatesPublicCache;
use App\Services\PublicContentCache;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SiteSetting extends Model
{
    use HasFactory, InvalidatesPublicCache;

    protected static function invalidatePublicCache(): void
    {
        PublicContentCache::forgetSettings();
    }

    protected $fillable = [
        'key',
        'value',
        'group',
    ];

    public const CACHE_KEY = 'ndc_site_settings';

    private const OPTIONAL_KEYS = [
        'brand_subtitle',
        'vat_number',
        'ico_registration_number',
        'companies_house_url',
        'logo_path',
        'favicon_path',
        'default_og_image_path',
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
            'brand_wordmark' => 'Nasir Digital',
            'brand_subtitle' => 'Consultancy Ltd',
            'company_number' => '15349586',
            'registration_jurisdiction' => 'Registered in England & Wales',
            'vat_number' => '',
            'ico_registration_number' => '',
            'companies_house_url' => 'https://find-and-update.company-information.service.gov.uk/company/15349586',
            'office_address' => '22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom',
            'contact_email' => 'info@ndc-agency.co.uk',
            'whatsapp_number' => '+44 7449 728800',
            'whatsapp_link' => 'https://wa.me/447449728800',
            'business_hours' => 'Monday – Saturday, 9:00 AM – 8:00 PM GMT',
            'availability_label' => 'Accepting Q1 2027 Advisory Partners',

            // Branding Media & Theme Colors
            'logo_path' => '',
            'favicon_path' => '',
            'hero_image_path' => '/images/ndc/hero-boardroom.webp',
            'about_hero_image_path' => '/images/ndc/hero-boardroom.webp',
            'default_og_image_path' => '',
            'theme_color_obsidian' => '#0E1116',
            'theme_color_forest' => '#12352C',
            'theme_color_forest_deep' => '#0D2821',
            'theme_color_brass' => '#C6923A',
            'theme_color_brass_soft' => '#D9AC5B',

            // Homepage Content & Featured Controls
            'hero_location_label' => 'Newcastle Upon Tyne, UK',
            'hero_headline_prefix' => 'Strategy',
            'hero_headline_emphasis' => 'first.',
            'hero_headline_suffix' => 'Everything digital, built in-house.',
            'hero_subcopy' => 'Nasir Digital Consultancy diagnoses what holds your business back — then unites dedicated video editors, graphic designers, software engineers, and marketers under one accountable UK-registered firm.',
            'hero_cta_label' => 'Book Strategy Audit',
            'hero_secondary_cta_label' => 'Explore five disciplines',
            'hero_glass_title' => 'Diagnostic-First Consultancy',
            'hero_glass_subtitle' => 'Serving UK & International Growth Businesses',
            'hero_showcase_label' => 'Watch Showcase',
            'hero_proof_items_json' => json_encode([
                ['value' => '5 Teams', 'label' => 'Strategy to Marketing'],
                ['value' => 'UK Ltd', 'label' => 'England & Wales Reg.'],
                ['value' => '100% IP', 'label' => 'Code, Brand & Masters'],
            ], JSON_UNESCAPED_UNICODE),
            'mandate_eyebrow' => 'The Integrated Mandate',
            'mandate_heading' => 'Five disconnected vendors create drag. One consultancy creates leverage.',
            'mandate_subcopy' => 'When a strategist, video editor, graphic designer, web developer, and ad buyer work in silos, leadership absorbs the coordination tax. NDC governs every craft from one written diagnosis.',
            'mandate_fragmented_heading' => 'Fragmented Vendor Setup',
            'mandate_fragmented_bullets' => "Strategy decks disconnected from real creative and engineering execution\nVideo editors and media buyers operating without shared conversion telemetry\nWebsites launched without cohesive brand identity or qualified intake funnels",
            'mandate_ndc_heading' => 'Nasir Digital Consultancy Model',
            'mandate_ndc_bullets' => "Every mandate opens with a senior commercial and technical diagnosis\nVideo, design, engineering, and marketing execute from one shared brief\nOne accountable UK-registered partner reporting on qualified pipeline",
            'disciplines_eyebrow' => 'In-House Disciplines',
            'disciplines_heading' => 'Five specialist divisions operating as one command desk.',
            'disciplines_link_label' => 'Compare all capabilities',
            'work_eyebrow' => 'Selected Work & Blueprints',
            'work_heading' => 'Execution architectures uniting strategy, craft, and scale.',
            'work_subcopy' => 'Representative capability blueprints illustrating NDC multi-team delivery standards.',
            'work_link_label' => 'Full archive',
            'process_eyebrow' => 'Operating Cadence',
            'process_heading' => 'From initial diagnosis to compounding delivery.',
            'process_link_label' => 'Detailed methodology',
            'models_eyebrow' => 'How Clients Engage NDC',
            'models_heading' => 'Three structured commercial models.',
            'models_subcopy' => 'Every scope is quoted transparently after diagnosis — no opaque retainer bloat.',
            'testimonials_eyebrow' => 'Verified Client Perspectives',
            'testimonials_heading' => 'Endorsed by the leadership teams we partner with.',
            'insights_eyebrow' => 'Executive Briefings',
            'insights_heading' => 'Latest insights from the consultancy desk.',
            'insights_link_label' => 'All briefings',
            'closing_eyebrow' => 'Begin With Clarity',
            'closing_heading' => 'Ready for one accountable partner to diagnose and build?',
            'closing_subcopy' => 'Submit a 90-second Strategy Audit brief. A senior consultant reviews your business beforehand and replies within one business day.',
            'homepage_work_limit' => '4',
            'homepage_show_testimonials' => '1',
            'homepage_show_insights' => '1',

            // Subpage Copy & Audit Options
            'capabilities_hero_eyebrow' => 'Five Integrated Capabilities',
            'capabilities_hero_title' => 'Every strategic, creative, technical, and marketing capability under one roof.',
            'capabilities_hero_subtitle' => 'Engage one specialist team for a targeted mandate or combine all five disciplines into a single managed growth program governed by senior consultants.',
            'work_hero_eyebrow' => 'Work Archive & Blueprints',
            'work_hero_title' => 'How we diagnose, design, engineer, and scale.',
            'work_hero_subtitle' => 'Representative execution blueprints demonstrating how NDC integrates multiple in-house teams around a single commercial outcome.',
            'work_cta_title' => 'Facing a similar challenge?',
            'work_cta_subtitle' => 'Let our consultants audit your current stack, brand, content, and acquisition funnel before prescribing a roadmap.',
            'insights_hero_eyebrow' => 'NDC Editorial & Advisory Briefings',
            'insights_hero_title' => 'Executive insights on strategy, creative production & digital scale.',
            'insights_hero_subtitle' => 'Practical frameworks written by our consultants, designers, editors, and software architects — built for decision-makers modernizing commercial operations.',
            'insights_empty_title' => 'Editorial briefings are being prepared',
            'insights_empty_subtitle' => 'Our senior consultants and studio leads publish verified technical and commercial guidance here as briefings complete editorial review.',
            'insights_callout_eyebrow' => 'Executive Strategy Audit',
            'insights_callout_title' => 'Want a senior diagnosis tailored to your commercial roadmap?',
            'insights_callout_subtitle' => 'Speak directly with our consultancy team covering strategy, video, brand systems, engineering, and acquisition.',
            'process_hero_eyebrow' => 'Diagnostic-First Methodology',
            'process_hero_title' => 'A disciplined process that removes guesswork before build begins.',
            'process_hero_subtitle' => 'Every NDC engagement follows four transparent stages — giving leadership full clarity on priorities, cost, timelines, and commercial outcomes.',
            'process_cta_title' => 'Start with Stage 01 today',
            'process_cta_subtitle' => 'Share your current situation and receive a tailored diagnostic response within one business day.',
            'process_cta_label' => 'Book Strategy Audit',
            'about_hero_eyebrow' => 'About the Firm',
            'about_hero_title' => 'One consultancy built to replace fragmented digital agencies.',
            'about_hero_subtitle' => '{{company_name}} exists for ambitious business owners who want senior strategic clarity backed by dedicated in-house video editors, graphic designers, software engineers, and digital marketers — accountable to real commercial outcomes.',
            'about_governance_eyebrow' => 'Corporate Governance',
            'about_governance_heading' => 'Built on UK compliance, transparent contracts, and full IP ownership.',
            'about_gov_card1_title' => 'UK Registered Entity',
            'about_gov_card2_title' => 'UK & Global Delivery',
            'about_gov_card2_body' => 'Serving British B2B and growth-stage brands alongside international partners with structured reporting and direct communication ({{business_hours}}).',
            'about_gov_card3_title' => '100% Client Ownership',
            'about_gov_card3_body' => 'Formal agreements guarantee complete client ownership of custom source code, brand identity systems, design templates, and final video masters upon settlement.',
            'about_faq_eyebrow' => 'Frequently Asked',
            'about_faq_heading' => 'Clarity before commitment.',
            'about_faq_subtitle' => 'Direct answers to the operational, legal, and commercial questions executives ask before starting a diagnostic audit.',
            'audit_hero_eyebrow' => 'Diagnostic Intake',
            'audit_hero_title' => 'Book a Strategic Business & Digital Audit',
            'audit_hero_subtitle' => 'Complete the three-step brief below so our senior consultant can review your business before our first call. You will receive a tracking reference code immediately.',
            'audit_next_heading' => 'What to Expect Next',
            'audit_next_steps' => "Instant unique NDC- tracking reference.\nSenior consultant reviews your website, positioning, and stated bottlenecks.\nResponse within one business day via your preferred channel with proposed call slots.",
            'audit_business_stages' => "New Venture / Pre-Launch\nGrowing SMB (Team 2–15)\nEstablished Business (Team 15–100)\nMulti-Branch / Enterprise",
            'audit_budget_tiers' => "Under £2,500 (Targeted Audit / Sprint)\n£2,500 – £7,500\n£7,500 – £20,000\n£20,000+ / Full Retainer\nAdvise after diagnostic call",
            'audit_timelines' => "Immediate (Next 2 weeks)\nWithin 30 days\nThis quarter (60–90 days)\nExploratory planning",

            // SEO & External Analytics
            'default_seo_title' => 'Nasir Digital Consultancy (NDC) — Strategic Digital Consultancy & Integrated Execution',
            'default_seo_description' => 'UK-registered executive digital consultancy uniting business strategy, cinema-grade video production, brand design, web/app engineering, and full-funnel marketing under one roof.',
            'seo_capabilities_title' => 'Capabilities | Nasir Digital Consultancy (NDC)',
            'seo_capabilities_description' => 'Explore our five integrated in-house disciplines: strategic consultancy, video production, brand design, web and mobile engineering, and digital marketing.',
            'seo_work_title' => 'Selected Work & Blueprints | Nasir Digital Consultancy (NDC)',
            'seo_work_description' => 'Explore integrated B2B execution blueprints across consultancy, video post-production, brand identity, software engineering, and full-funnel marketing.',
            'seo_insights_title' => 'Executive Insights & Briefings | Nasir Digital Consultancy (NDC)',
            'seo_insights_description' => 'Practical strategy briefs, engineering notes, brand systems thinking, and full-funnel growth perspectives from Nasir Digital Consultancy.',
            'seo_process_title' => 'Operating Process | Nasir Digital Consultancy (NDC)',
            'seo_process_description' => 'How NDC diagnoses commercial bottlenecks first, then coordinates creative, engineering, and marketing teams through one accountable operating cadence.',
            'seo_about_title' => 'About NDC | Nasir Digital Consultancy Limited',
            'seo_about_description' => 'Registered in England & Wales (Company No. 15349586). Meet the consultancy framework uniting executive strategy, creative production, engineering, and growth marketing.',
            'seo_audit_title' => 'Book a Strategy Audit | Nasir Digital Consultancy (NDC)',
            'seo_audit_description' => 'Request a structured 30-minute diagnostic consultation with Nasir Digital Consultancy. Receive a custom reference code and response within one business day.',
            'ga4_measurement_id' => '',

            // Social, Media, Footer & Navigation
            'youtube_url' => 'https://www.youtube.com/@Nasdigitalgrowth',
            'linkedin_url' => '',
            'x_url' => '',
            'instagram_url' => '',
            'showreel_url' => 'https://www.youtube.com/@Nasdigitalgrowth',
            'footer_summary' => 'Senior British consultancy uniting business diagnosis, cinema-grade video production, brand systems, web & mobile engineering, and full-funnel digital marketing.',
            'footer_firm_heading' => 'Firm',
            'footer_governance_heading' => 'Governance',
            'footer_contact_heading' => 'Executive Desk',
            'footer_copyright_suffix' => 'All rights reserved.',
            'nav_show_insights' => '1',
            'nav_cta_label' => 'Book Strategy Audit',
            'nav_whatsapp_label' => 'WhatsApp Desk',
            'nav_links_json' => json_encode([
                ['label' => 'Capabilities', 'href' => '/capabilities'],
                ['label' => 'Work', 'href' => '/work'],
                ['label' => 'Insights', 'href' => '/insights'],
                ['label' => 'Process', 'href' => '/process'],
                ['label' => 'About', 'href' => '/about'],
            ], JSON_UNESCAPED_UNICODE),

            // Email Copy Templates
            'email_client_subject' => 'Strategy Audit Brief Received ({{reference_code}}) — {{short_name}}',
            'email_client_heading' => 'Your Strategy Audit brief is confirmed.',
            'email_client_intro' => 'Thank you for submitting a diagnostic inquiry for {{company_name}}. A senior consultant will review your stated priorities and respond within one business day ({{business_hours}}).',
            'email_admin_subject' => '[NDC Lead {{reference_code}}] {{company_name}} — Strategy Audit Brief',
            'email_reset_subject' => 'Reset Your NDC Command Desk Password',
        ];
    }

    public static function getAllCached(): array
    {
        $defaults = static::defaults();

        return PublicContentCache::settings(function () use ($defaults) {
            $stored = static::query()->pluck('value', 'key')->toArray();

            $merged = $defaults;
            foreach ($stored as $key => $val) {
                if (! array_key_exists($key, $defaults)) {
                    continue;
                }
                if (in_array($key, self::OPTIONAL_KEYS, true)) {
                    $merged[$key] = (string) ($val ?? '');
                } elseif ($val !== null && $val !== '') {
                    $merged[$key] = $val;
                }
            }

            return $merged;
        }, $defaults);
    }

    public static function clearCache(): void
    {
        PublicContentCache::forgetSettings();
    }
}
