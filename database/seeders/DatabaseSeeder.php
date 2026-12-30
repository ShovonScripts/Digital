<?php

namespace Database\Seeders;

use App\Models\BlogCategory;
use App\Models\CaseStudy;
use App\Models\Faq;
use App\Models\Service;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\PublicContentCache;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->first();

        if (! $admin) {
            $admin = new User;
            $admin->forceFill([
                'name' => 'NDC Executive Admin',
                'email' => 'admin@ndc-agency.co.uk',
                'password' => Hash::make((string) env('NDC_ADMIN_PASSWORD', 'NdcExecutive!2026')),
                'role' => User::ROLE_SUPER_ADMIN,
                'is_active' => true,
                'email_verified_at' => now(),
            ])->save();
        } elseif ($admin->role !== User::ROLE_SUPER_ADMIN) {
            $admin->forceFill(['role' => User::ROLE_SUPER_ADMIN, 'is_active' => true])->save();
        }

        $settings = [
            ['key' => 'company_name', 'value' => 'NASIR DIGITAL CONSULTANCY LIMITED', 'group' => 'identity'],
            ['key' => 'short_name', 'value' => 'Nasir Digital Consultancy', 'group' => 'identity'],
            ['key' => 'company_number', 'value' => '15349586', 'group' => 'identity'],
            ['key' => 'registration_jurisdiction', 'value' => 'Registered in England & Wales', 'group' => 'identity'],
            ['key' => 'office_address', 'value' => '22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom', 'group' => 'contact'],
            ['key' => 'contact_email', 'value' => 'info@ndc-agency.co.uk', 'group' => 'contact'],
            ['key' => 'whatsapp_number', 'value' => '+44 7449 728800', 'group' => 'contact'],
            ['key' => 'whatsapp_link', 'value' => 'https://wa.me/447449728800', 'group' => 'contact'],
            ['key' => 'business_hours', 'value' => 'Monday – Saturday, 9:00 AM – 8:00 PM GMT', 'group' => 'contact'],
            ['key' => 'youtube_url', 'value' => 'https://www.youtube.com/@Nasdigitalgrowth', 'group' => 'social'],
            ['key' => 'availability_label', 'value' => 'Accepting Q1 2027 Advisory Partners', 'group' => 'operations'],
            ['key' => 'showreel_url', 'value' => 'https://www.youtube.com/@Nasdigitalgrowth', 'group' => 'media'],
        ];

        $now = now();
        $settingRows = array_map(fn (array $setting) => [
            ...$setting,
            'created_at' => $now,
            'updated_at' => $now,
        ], $settings);

        SiteSetting::upsert($settingRows, ['key'], ['value', 'group', 'updated_at']);

        $services = [
            [
                'slug' => 'strategic-consultancy',
                'pillar_number' => '01',
                'title' => 'Strategic Business Consultancy',
                'tagline' => 'Diagnose the bottleneck before investing a single pound in execution.',
                'summary' => 'Senior advisory covering business model diagnosis, digital infrastructure audits, operational bottlenecks, and sequenced 90-day growth roadmaps.',
                'description' => 'Most businesses do not suffer from a lack of vendors; they suffer from disconnected decisions. Our consultants sit with leadership first to listen deeply, audit commercial performance, inspect customer journeys, and map what actually prevents revenue or operational scale. Every downstream video, brand asset, software build, and marketing campaign is governed by that written strategy.',
                'deliverables' => [
                    'Executive discovery & commercial bottleneck audit',
                    'Customer acquisition & conversion funnel diagnostics',
                    'Technology stack, CRM & workflow architecture review',
                    'Sequenced 90-day execution & budget allocation roadmap',
                    'Competitive positioning & offer structure refinement',
                    'Bi-weekly board-level reporting & KPI governance',
                ],
                'outcomes' => [
                    'Single accountable roadmap across creative, tech & marketing',
                    'Elimination of wasted ad spend and duplicated vendor retainers',
                    'Clear KPI baselines before build or media spend begins',
                ],
                'image_path' => '/images/ndc/work-digital-platform.webp',
                'sort_order' => 1,
                'is_active' => true,
            ],
            [
                'slug' => 'video-production',
                'pillar_number' => '02',
                'title' => 'Video Production & Post-Production',
                'tagline' => 'Cinema-grade commercial editing built to retain attention and convert.',
                'summary' => 'Dedicated senior editors producing executive brand films, product explainers, paid-ad video creatives, and multi-platform retention reels.',
                'description' => 'Modern buying committees judge authority within the first four seconds of video. Our in-house editing and post-production suite transforms raw footage, founder interviews, and product captures into structured commercial narratives — calibrated with color grading, motion typography, sound design, and platform-native aspect ratios ready for websites, sales decks, and paid social.',
                'deliverables' => [
                    'Commercial brand films & company overview showreels',
                    'High-retention paid social ad cuts (Meta, YouTube, LinkedIn)',
                    'Founder authority & executive thought-leadership series',
                    'Color grading, audio mastering & custom sound design',
                    'Motion graphics, kinetic typography & product explainers',
                    'Multi-ratio delivery packs (16:9, 9:16, 1:1) with captions',
                ],
                'outcomes' => [
                    'Stronger hook retention across paid and organic video feeds',
                    'Broadcast-ready polish aligned with brand guidelines',
                    'Predictable monthly creative throughput for testing',
                ],
                'image_path' => '/images/ndc/pillar-video.webp',
                'sort_order' => 2,
                'is_active' => true,
            ],
            [
                'slug' => 'graphic-design-brand',
                'pillar_number' => '03',
                'title' => 'Graphic Design & Brand Systems',
                'tagline' => 'Visual identity engineered to signal enterprise credibility at a glance.',
                'summary' => 'Comprehensive brand identities, design systems, investor pitch decks, campaign creative packs, and print-ready corporate collateral.',
                'description' => 'Visual inconsistency quietly erodes trust — especially when a business raises prices or enters competitive UK and international markets. Our masterclass designers craft cohesive, typographically disciplined visual systems that unify your website, social channels, advertising creative, sales proposals, and packaging under one unmistakable standard.',
                'deliverables' => [
                    'Brand identity systems, marks & typographic hierarchies',
                    'Comprehensive digital & print brand guideline manuals',
                    'High-converting static ad creative & carousel systems',
                    'Investor pitch decks, sales proposals & capability brochures',
                    'Product packaging, retail visuals & exhibition graphics',
                    'Reusable Figma & social template libraries for internal teams',
                ],
                'outcomes' => [
                    'Cohesive premium presence across every client touchpoint',
                    'Faster campaign launch cycles with scalable design kits',
                    'Higher perceived value in proposals and procurement reviews',
                ],
                'image_path' => '/images/ndc/pillar-design.webp',
                'sort_order' => 3,
                'is_active' => true,
            ],
            [
                'slug' => 'web-app-engineering',
                'pillar_number' => '04',
                'title' => 'Web & Mobile App Engineering',
                'tagline' => 'Fast, maintainable digital platforms engineered for commercial scale.',
                'summary' => 'Custom websites, full-stack web applications, e-commerce platforms, client portals, and mobile apps built with React, Next.js, Vue, and Laravel.',
                'description' => 'A website or application should never be a fragile brochure. Our engineering team architects responsive, SEO-ready, conversion-focused platforms and operational software tailored to your exact workflows — from corporate flagship websites and custom admin dashboards to booking engines, SaaS MVPs, and cross-platform mobile applications.',
                'deliverables' => [
                    'Custom corporate websites & high-conversion landing funnels',
                    'Full-stack web applications, portals & internal dashboards',
                    'Laravel, React, Vue & Next.js architecture and APIs',
                    'E-commerce storefronts with secure payment integrations',
                    'iOS & Android mobile application development',
                    'Performance optimization, security hardening & technical SEO',
                ],
                'outcomes' => [
                    'Sub-second perceived load speeds and reliable uptime',
                    'Full source-code and IP ownership with clean documentation',
                    'Built-in CMS and CRM controls for effortless team updates',
                ],
                'image_path' => '/images/ndc/pillar-engineering.webp',
                'sort_order' => 4,
                'is_active' => true,
            ],
            [
                'slug' => 'digital-marketing',
                'pillar_number' => '05',
                'title' => 'Full-Funnel Digital Marketing',
                'tagline' => 'Measurable acquisition systems anchored to real pipeline revenue.',
                'summary' => 'Integrated paid media, search optimization, landing-page conversion testing, lead-nurturing automation, and executive attribution reporting.',
                'description' => 'Creative excellence and clean software achieve their full commercial return when paired with disciplined distribution. Our marketing specialists work side by side with our editors, designers, and developers — rapidly testing creative variations, optimizing landing experiences, and reporting on qualified pipeline rather than vanity impressions.',
                'deliverables' => [
                    'Paid acquisition management (Meta, Google Search, LinkedIn, YouTube)',
                    'Technical & content SEO strategy with conversion tracking',
                    'Funnel architecture, A/B testing & landing page CRO',
                    'Email, WhatsApp & CRM lead-nurturing automation',
                    'Server-side analytics, GA4 & revenue attribution setup',
                    'Weekly performance reviews & executive growth dashboards',
                ],
                'outcomes' => [
                    'Transparent cost-per-qualified-lead and ROAS visibility',
                    'Rapid feedback loops linking ad data directly to creative',
                    'Compounding organic authority alongside paid demand capture',
                ],
                'image_path' => '/images/ndc/hero-boardroom.webp',
                'sort_order' => 5,
                'is_active' => true,
            ],
        ];

        foreach ($services as $service) {
            Service::updateOrCreate(['slug' => $service['slug']], $service);
        }

        $caseStudies = [
            [
                'slug' => 'integrated-b2b-rebrand-and-platform-blueprint',
                'title' => 'Integrated B2B Rebrand & Lead-Capture Platform',
                'client_sector' => 'UK B2B Commercial Services',
                'category' => 'consultancy',
                'disciplines' => ['Strategic Consultancy', 'Brand Systems', 'Web Engineering'],
                'summary' => 'Consolidating three disconnected regional websites and outdated collateral into a single executive consultancy platform engineered for inbound RFPs.',
                'challenge' => 'A growing UK commercial services firm relied on referrals while losing enterprise tenders to smaller competitors with sharper digital authority. Three separate vendors managed their logo, website, and ads with conflicting messaging.',
                'diagnosis' => 'Our consultancy audit identified unclear service tiers, slow mobile page loads, zero structured discovery funnel, and no unified visual language across proposals and web touchpoints.',
                'execution' => 'We replaced fragmented vendor scopes with one sequenced 90-day program: executive positioning workshop, complete visual identity system, Laravel + React flagship platform with a multi-step inquiry funnel, and sales-ready PDF proposal templates.',
                'metrics' => [
                    ['label' => 'Vendor Silos Replaced', 'value' => '3 → 1'],
                    ['label' => 'Delivery Roadmap', 'value' => '90 Days'],
                    ['label' => 'Core Disciplines', 'value' => '4 Teams'],
                ],
                'thumbnail_path' => '/images/ndc/work-brand-system.webp',
                'video_url' => null,
                'is_featured' => true,
                'is_published' => true,
                'sort_order' => 1,
            ],
            [
                'slug' => 'commercial-showreel-and-ad-creative-engine',
                'title' => 'Commercial Showreel & Paid-Social Creative Engine',
                'client_sector' => 'Growth-Stage D2C Brand',
                'category' => 'video',
                'disciplines' => ['Video Production', 'Graphic Design', 'Digital Marketing'],
                'summary' => 'A structured monthly post-production system turning raw product shoots into high-retention hero films and testable paid-social creative variations.',
                'challenge' => 'Rising paid acquisition costs stalled growth because ad accounts relied on repetitive static images and infrequent, ungraded video cuts that fatigued within ten days.',
                'diagnosis' => 'Reviewing creative retention data revealed steep drop-offs in the first three seconds, inconsistent color treatment, and missing captioning for sound-off mobile viewers.',
                'execution' => 'Our post-production suite built a modular editing architecture: calibrated cinema grading, three hook variations per concept, custom kinetic callouts, and synchronized 16:9 / 9:16 exports delivered straight to media buyers on a weekly cadence.',
                'metrics' => [
                    ['label' => 'Hook Variants / Concept', 'value' => '3 Cuts'],
                    ['label' => 'Export Formats', 'value' => '16:9 · 9:16'],
                    ['label' => 'Production Cadence', 'value' => 'Weekly'],
                ],
                'thumbnail_path' => '/images/ndc/work-cinema-set.webp',
                'video_url' => 'https://www.youtube.com/@Nasdigitalgrowth',
                'is_featured' => true,
                'is_published' => true,
                'sort_order' => 2,
            ],
            [
                'slug' => 'enterprise-brand-identity-and-pitch-system',
                'title' => 'Enterprise Visual Identity & Investor Pitch System',
                'client_sector' => 'Advisory & Financial Tech',
                'category' => 'graphics',
                'disciplines' => ['Graphic Design', 'Strategic Consultancy'],
                'summary' => 'A restrained typographic identity system, stationery suite, and modular boardroom deck framework built for high-trust procurement meetings.',
                'challenge' => 'Before approaching institutional partners, leadership needed to graduate from improvised templates to a cohesive, unmistakable corporate identity that commanded senior-level confidence.',
                'diagnosis' => 'The existing brand relied on generic stock gradients and mismatched fonts across web, decks, and executive documents — subtly signalling early-stage risk during due diligence.',
                'execution' => 'Our design studio established a strict typographic scale, deep architectural color palette, print and digital guideline manual, modular 30-slide investor deck, and editable social authority kits.',
                'metrics' => [
                    ['label' => 'Guideline Depth', 'value' => '40+ Specs'],
                    ['label' => 'Modular Deck Slides', 'value' => '30 Master'],
                    ['label' => 'Asset Format', 'value' => 'Web + Print'],
                ],
                'thumbnail_path' => '/images/ndc/pillar-design.webp',
                'video_url' => null,
                'is_featured' => true,
                'is_published' => true,
                'sort_order' => 3,
            ],
            [
                'slug' => 'custom-client-portal-and-operations-platform',
                'title' => 'Custom Operations Portal & CRM Architecture',
                'client_sector' => 'Multi-Branch Service Operator',
                'category' => 'development',
                'disciplines' => ['Web Engineering', 'Strategic Consultancy'],
                'summary' => 'Replacing brittle spreadsheets and manual WhatsApp follow-ups with a centralized Laravel + React booking, lead-tracking, and client portal.',
                'challenge' => 'Inquiry volume outgrew spreadsheet tracking, causing slow response times, missed follow-ups, and zero executive visibility into pipeline status across departments.',
                'diagnosis' => 'Process mapping showed team members copying lead details manually between email, spreadsheets, and messaging apps four times per prospective client.',
                'execution' => 'Our engineers architected a fast, role-protected web platform featuring structured intake forms, automated reference codes, lead stage pipelines, content management, and instant mobile responsiveness hosted cleanly on cost-efficient infrastructure.',
                'metrics' => [
                    ['label' => 'Architecture', 'value' => 'Laravel + React'],
                    ['label' => 'CMS Control', 'value' => '100% Admin'],
                    ['label' => 'Hosting Overhead', 'value' => 'Optimized'],
                ],
                'thumbnail_path' => '/images/ndc/pillar-engineering.webp',
                'video_url' => null,
                'is_featured' => true,
                'is_published' => true,
                'sort_order' => 4,
            ],
            [
                'slug' => 'full-funnel-demand-capture-architecture',
                'title' => 'Full-Funnel Search & Paid Demand Capture',
                'client_sector' => 'Regional B2B Specialist',
                'category' => 'marketing',
                'disciplines' => ['Digital Marketing', 'Web Engineering', 'Graphic Design'],
                'summary' => 'Aligning high-intent search campaigns, tailored landing pages, and weekly creative iteration around qualified consultation bookings.',
                'challenge' => 'Previous campaigns generated high click counts and low-quality inquiries because ad copy, landing pages, and follow-up scripts operated in complete isolation.',
                'diagnosis' => 'Attribution auditing exposed broken conversion events, broad keyword waste, and generic homepage routing that forced prospects to hunt for relevant service details.',
                'execution' => 'We deployed dedicated campaign landing pages, server-ready conversion tracking, intent-segmented ad groups, custom visual assets, and a weekly executive scorecard tying spend directly to qualified sales calls.',
                'metrics' => [
                    ['label' => 'Reporting Cadence', 'value' => 'Weekly'],
                    ['label' => 'Funnel Alignment', 'value' => 'End-to-End'],
                    ['label' => 'Lead Qualification', 'value' => '3-Step Form'],
                ],
                'thumbnail_path' => '/images/ndc/work-digital-platform.webp',
                'video_url' => null,
                'is_featured' => false,
                'is_published' => true,
                'sort_order' => 5,
            ],
            [
                'slug' => 'executive-youtube-and-authority-system',
                'title' => 'Executive Video Authority & Content Distribution',
                'client_sector' => 'UK Executive & Founder Media',
                'category' => 'video',
                'disciplines' => ['Video Production', 'Graphic Design', 'Digital Marketing'],
                'summary' => 'Transforming a single monthly founder recording session into a month of flagship videos, short-form reels, thumbnails, and LinkedIn assets.',
                'challenge' => 'Busy executives lacked the internal bandwidth to script, edit, design thumbnails, and publish authoritative video content consistently.',
                'diagnosis' => 'Ad-hoc recording without post-production packaging produced inconsistent reach and missed opportunities to nurture inbound buyers already researching the firm.',
                'execution' => 'NDC introduced a turnkey production workflow: strategic topic briefs, full long-form editing, bespoke thumbnail design systems, captioned vertical cuts, and SEO metadata ready for publishing across YouTube and LinkedIn.',
                'metrics' => [
                    ['label' => 'Recording Input', 'value' => '1 Session / Mo'],
                    ['label' => 'Output Pack', 'value' => 'Multi-Channel'],
                    ['label' => 'Thumbnail System', 'value' => 'Custom Brand'],
                ],
                'thumbnail_path' => '/images/ndc/pillar-video.webp',
                'video_url' => 'https://www.youtube.com/@Nasdigitalgrowth',
                'is_featured' => false,
                'is_published' => true,
                'sort_order' => 6,
            ],
        ];

        foreach ($caseStudies as $caseStudy) {
            CaseStudy::updateOrCreate(['slug' => $caseStudy['slug']], $caseStudy);
        }

        $faqs = [
            [
                'category' => 'Engagement Model',
                'question' => 'Why does Nasir Digital Consultancy start with strategy before creative or development?',
                'answer' => 'Most digital waste happens when businesses hire a video editor, designer, developer, or ad buyer before diagnosing the real commercial bottleneck. Our consultancy phase aligns leadership on positioning, offer structure, conversion flow, and priorities so every asset built afterwards serves one measurable business outcome.',
                'sort_order' => 1,
                'is_published' => true,
            ],
            [
                'category' => 'Engagement Model',
                'question' => 'Can we engage a single specialist team, or do we need the full 360° retainer?',
                'answer' => 'You can engage NDC either for a focused discipline — such as a flagship website build, brand identity overhaul, or monthly video editing suite — or as your complete outsourced growth department combining consultancy, creative, engineering, and marketing under one accountable lead.',
                'sort_order' => 2,
                'is_published' => true,
            ],
            [
                'category' => 'Company & Compliance',
                'question' => 'Is Nasir Digital Consultancy a registered UK company?',
                'answer' => 'Yes. NASIR DIGITAL CONSULTANCY LIMITED is registered in England & Wales (Company No. 15349586) with its registered office at 22 Kingsley Terrace, Newcastle Upon Tyne, NE4 6PN, United Kingdom. We operate with formal service agreements, clear deliverables, and transparent invoicing.',
                'sort_order' => 3,
                'is_published' => true,
            ],
            [
                'category' => 'Working Globally',
                'question' => 'Do you only work with UK clients, or do you support international businesses?',
                'answer' => 'While we are headquartered in the United Kingdom and serve British B2B and D2C companies closely, our advisory and execution teams collaborate smoothly with clients across Europe, North America, the Middle East, and South Asia using structured async reviews and scheduled strategy calls.',
                'sort_order' => 4,
                'is_published' => true,
            ],
            [
                'category' => 'Delivery & Ownership',
                'question' => 'Do we retain full ownership of source code, designs, and video masters?',
                'answer' => 'Yes. Upon completion and final settlement of each agreed milestone, your business retains 100% ownership of custom websites, application source code, approved brand assets, design files, and final video deliverables.',
                'sort_order' => 5,
                'is_published' => true,
            ],
            [
                'category' => 'Timelines',
                'question' => 'What are typical turnaround times for audits, websites, and creative packs?',
                'answer' => 'Initial strategy audits and written diagnostic roadmaps are typically delivered within 7–10 business days. Corporate websites generally launch in 4–6 weeks, custom web/mobile applications in 6–12 weeks depending on scope, and video/graphic creative packs operate on agile weekly delivery cycles.',
                'sort_order' => 6,
                'is_published' => true,
            ],
            [
                'category' => 'Investment',
                'question' => 'How are engagements priced?',
                'answer' => 'We quote transparently after the initial Strategy Audit so pricing reflects real scope rather than guesswork. Projects are available as fixed-scope milestones (for audits, brand systems, websites, and apps) or structured monthly partnerships (for ongoing video, design, marketing, and advisory support).',
                'sort_order' => 7,
                'is_published' => true,
            ],
            [
                'category' => 'Getting Started',
                'question' => 'What happens immediately after we submit the Strategy Audit form?',
                'answer' => 'You receive a unique NDC reference code on screen immediately. Within one business day (Monday–Saturday, 9:00 AM – 8:00 PM GMT), a senior consultant reviews your brief, researches your current digital footprint, and reaches out via your preferred channel to schedule your diagnostic call.',
                'sort_order' => 8,
                'is_published' => true,
            ],
        ];

        foreach ($faqs as $faq) {
            Faq::updateOrCreate(['question' => $faq['question']], $faq);
        }

        $blogCategories = [
            ['slug' => 'digital-strategy', 'name' => 'Digital Strategy', 'description' => 'Commercial diagnostics, vendor consolidation, and 90-day growth governance.', 'sort_order' => 1],
            ['slug' => 'video-creative', 'name' => 'Video & Creative', 'description' => 'Retention editing, commercial showreels, and paid-social creative systems.', 'sort_order' => 2],
            ['slug' => 'brand-systems', 'name' => 'Brand Systems', 'description' => 'Executive identity architecture, typography, and enterprise positioning.', 'sort_order' => 3],
            ['slug' => 'web-app-engineering', 'name' => 'Web & App Engineering', 'description' => 'Full-stack Laravel, React, Next.js, and conversion-focused web platforms.', 'sort_order' => 4],
            ['slug' => 'growth-marketing', 'name' => 'Growth Marketing', 'description' => 'Attribution, paid acquisition, search visibility, and pipeline velocity.', 'sort_order' => 5],
        ];

        foreach ($blogCategories as $category) {
            BlogCategory::updateOrCreate(['slug' => $category['slug']], $category);
        }

        PublicContentCache::clear();
    }
}
