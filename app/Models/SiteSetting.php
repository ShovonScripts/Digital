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
            'hero_headline_suffix' => 'Brand, video, web & marketing in one team.',
            'hero_subcopy' => 'We help businesses grow with one dedicated UK team — combining business advice, video editing, brand design, website & app development, and online marketing under one roof.',
            'hero_cta_label' => 'Book Free Audit',
            'hero_secondary_cta_label' => 'Explore our 5 services',
            'hero_glass_title' => 'Strategy, Creative, Web & Marketing',
            'hero_glass_subtitle' => 'One UK team supporting local & international businesses',
            'hero_showcase_label' => 'Watch Showcase',
            'hero_proof_items_json' => json_encode([
                ['value' => '5 Teams', 'label' => 'Strategy to Marketing'],
                ['value' => 'UK Ltd', 'label' => 'Registered UK Company'],
                ['value' => '100% Yours', 'label' => 'Full Code & Asset Ownership'],
            ], JSON_UNESCAPED_UNICODE),
            'mandate_eyebrow' => 'Why One Team',
            'mandate_heading' => 'Working with five separate agencies slows you down. One team keeps everything aligned.',
            'mandate_subcopy' => 'When different freelancers handle your logo, website, videos, and ads separately, you waste time coordinating them. With NDC, one dedicated team plans and builds everything together.',
            'mandate_fragmented_heading' => 'Hiring Separate Agencies',
            'mandate_fragmented_bullets' => "Plans that don't match what designers and developers actually build\nVideo editors and ad managers working without shared goals\nWebsites that look disconnected from your brand and fail to bring inquiries",
            'mandate_ndc_heading' => 'Working With Nasir Digital',
            'mandate_ndc_bullets' => "Every project starts with a clear, honest review of what your business needs\nVideo, design, web/app, and marketing teams work together from one plan\nOne UK-registered partner accountable for real leads and results",
            'disciplines_eyebrow' => 'Our 5 In-House Services',
            'disciplines_heading' => 'Everything your business needs online — handled by one team.',
            'disciplines_link_label' => 'Compare all services',
            'work_eyebrow' => 'Example Projects',
            'work_heading' => 'See how we plan, design, build, and grow businesses.',
            'work_subcopy' => 'Project blueprints showing how our five teams work together across strategy, video, design, websites, and marketing.',
            'work_link_label' => 'View all work',
            'process_eyebrow' => 'How We Work',
            'process_heading' => 'Four simple steps from first call to measurable growth.',
            'process_link_label' => 'See full process',
            'models_eyebrow' => 'Ways to Work Together',
            'models_heading' => 'Three clear options — start small or go all-in.',
            'models_subcopy' => 'Every option starts with a free discovery call and a clear written quote before you spend anything.',
            'testimonials_eyebrow' => 'Client Feedback',
            'testimonials_heading' => 'What business owners say about working with us.',
            'insights_eyebrow' => 'Guides & Insights',
            'insights_heading' => 'Practical advice from our team.',
            'insights_link_label' => 'All articles',
            'closing_eyebrow' => 'Start With a Free Review',
            'closing_heading' => "Not sure where to start? Let's review your business together.",
            'closing_subcopy' => 'Send a quick 90-second brief — completely free, no obligation. A senior consultant will review your website and reply within one business day.',
            'homepage_work_limit' => '4',
            'homepage_show_testimonials' => '1',
            'homepage_show_insights' => '1',

            // Subpage Copy & Audit Options
            'capabilities_hero_eyebrow' => 'Our 5 Services',
            'capabilities_hero_title' => 'Strategy, video, brand design, websites & marketing — all under one roof.',
            'capabilities_hero_subtitle' => 'Hire us for a single service like a new website or video editing, or combine all five teams into one complete digital growth department.',
            'work_hero_eyebrow' => 'Selected Work & Examples',
            'work_hero_title' => 'How we plan, design, build, and market for our clients.',
            'work_hero_subtitle' => 'Example projects showing how our in-house teams connect strategy, creative production, websites, and marketing to drive real inquiries.',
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
            'process_hero_eyebrow' => 'How We Work',
            'process_hero_title' => 'A simple four-step process with no guesswork or surprises.',
            'process_hero_subtitle' => 'You always know what happens next, what it costs, and when it will be delivered — starting with a free initial review.',
            'process_cta_title' => 'Ready to take Step 01?',
            'process_cta_subtitle' => 'Tell us about your business in 90 seconds. Your first review and call are completely free.',
            'process_cta_label' => 'Book Free Audit',
            'about_hero_eyebrow' => 'About Us',
            'about_hero_title' => 'One UK team built to replace scattered freelancers and agencies.',
            'about_hero_subtitle' => '{{company_name}} helps business owners get clear advice and reliable execution — uniting video editors, graphic designers, web & app developers, and marketers in one accountable company.',
            'about_governance_eyebrow' => 'Trust & Standards',
            'about_governance_heading' => 'Registered in the UK, transparent pricing, and 100% ownership of your work.',
            'about_gov_card1_title' => 'UK Registered Entity',
            'about_gov_card2_title' => 'UK & Global Delivery',
            'about_gov_card2_body' => 'Serving British B2B and growth-stage brands alongside international partners with structured reporting and direct communication ({{business_hours}}).',
            'about_gov_card3_title' => '100% Client Ownership',
            'about_gov_card3_body' => 'Formal agreements guarantee complete client ownership of custom source code, brand identity systems, design templates, and final video masters upon settlement.',
            'about_faq_eyebrow' => 'Frequently Asked',
            'about_faq_heading' => 'Common questions, answered plainly.',
            'about_faq_subtitle' => 'Clear answers about how we work, pricing, timelines, and ownership before you book a call.',
            'audit_hero_eyebrow' => 'Free Consultation & Review',
            'audit_hero_title' => 'Book Your Free Business & Digital Review',
            'audit_hero_subtitle' => 'Takes about 90 seconds — no cost and no obligation. Share what you want to improve, and a senior consultant will review your site and reply within one business day.',
            'audit_next_heading' => 'What Happens Next (100% Free)',
            'audit_next_steps' => "You get an instant NDC- tracking reference on screen.\nA senior consultant reviews your website and goals beforehand.\nWe reply within 1 business day on your preferred channel to arrange a free intro call.",
            'audit_business_stages' => "New Venture / Pre-Launch\nGrowing SMB (Team 2–15)\nEstablished Business (Team 15–100)\nMulti-Branch / Enterprise",
            'audit_budget_tiers' => "Under £2,500 (Targeted Audit / Sprint)\n£2,500 – £7,500\n£7,500 – £20,000\n£20,000+ / Full Retainer\nNot sure yet — advise me on the call",
            'audit_timelines' => "As soon as possible (Next 2 weeks)\nWithin 30 days\nIn the next 2–3 months\nJust exploring options",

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
            'footer_summary' => 'UK-registered digital consultancy uniting business strategy, video production, brand design, website & app development, and online marketing in one team.',
            'footer_firm_heading' => 'Navigation',
            'footer_governance_heading' => 'Policies & Social',
            'footer_contact_heading' => 'Contact Us',
            'footer_copyright_suffix' => 'All rights reserved.',
            'nav_show_insights' => '1',
            'nav_cta_label' => 'Book Free Audit',
            'nav_whatsapp_label' => 'WhatsApp',
            'nav_links_json' => json_encode([
                ['label' => 'Services', 'href' => '/capabilities'],
                ['label' => 'Work', 'href' => '/work'],
                ['label' => 'How We Work', 'href' => '/process'],
                ['label' => 'Insights', 'href' => '/insights'],
                ['label' => 'About', 'href' => '/about'],
                ['label' => 'Contact', 'href' => '/audit'],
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
