<?php

namespace Database\Seeders;

use App\Models\BlogCategory;
use App\Models\CaseStudy;
use App\Models\EngagementModel;
use App\Models\Faq;
use App\Models\LegalPage;
use App\Models\ProcessStage;
use App\Models\Service;
use App\Models\SiteSetting;
use App\Models\User;
use App\Models\WorkCategory;
use App\Services\PublicContentCache;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->first();

        if (! $admin) {
            $configuredPassword = config('auth.seed_admin_password');
            $seedPassword = is_string($configuredPassword) ? trim($configuredPassword) : '';

            if (app()->isProduction()) {
                if ($seedPassword === '' || strlen($seedPassword) < 12 || $seedPassword === 'NdcExecutive!2026') {
                    throw new \RuntimeException(
                        'NDC_ADMIN_PASSWORD must be set to a unique password (12+ characters) before seeding in production.'
                    );
                }
            } elseif ($seedPassword === '') {
                $seedPassword = 'NdcExecutive!2026';
            }

            $admin = new User;
            $admin->forceFill([
                'name' => 'NDC Executive Admin',
                'email' => 'admin@ndc-agency.co.uk',
                'password' => Hash::make($seedPassword),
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

        SiteSetting::insertOrIgnore($settingRows);

        $services = [
            [
                'slug' => 'strategic-consultancy',
                'pillar_number' => '01',
                'title' => 'Strategic Business Consultancy',
                'short_label' => 'Consultancy',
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
                'short_label' => 'Video Suite',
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
                'short_label' => 'Brand Design',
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
                'short_label' => 'Web & Apps',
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
                'short_label' => 'Marketing',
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
            Service::firstOrCreate(['slug' => $service['slug']], $service);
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
            CaseStudy::withTrashed()->firstOrCreate(['slug' => $caseStudy['slug']], $caseStudy);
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
            Faq::firstOrCreate(['question' => $faq['question']], $faq);
        }

        $blogCategories = [
            ['slug' => 'digital-strategy', 'name' => 'Digital Strategy', 'description' => 'Commercial diagnostics, vendor consolidation, and 90-day growth governance.', 'sort_order' => 1],
            ['slug' => 'video-creative', 'name' => 'Video & Creative', 'description' => 'Retention editing, commercial showreels, and paid-social creative systems.', 'sort_order' => 2],
            ['slug' => 'brand-systems', 'name' => 'Brand Systems', 'description' => 'Executive identity architecture, typography, and enterprise positioning.', 'sort_order' => 3],
            ['slug' => 'web-app-engineering', 'name' => 'Web & App Engineering', 'description' => 'Full-stack Laravel, React, Next.js, and conversion-focused web platforms.', 'sort_order' => 4],
            ['slug' => 'growth-marketing', 'name' => 'Growth Marketing', 'description' => 'Attribution, paid acquisition, search visibility, and pipeline velocity.', 'sort_order' => 5],
        ];

        foreach ($blogCategories as $category) {
            BlogCategory::firstOrCreate(['slug' => $category['slug']], $category);
        }

        $workCategories = [
            ['slug' => 'consultancy', 'name' => 'Strategic Consultancy', 'short_label' => 'Consultancy', 'description' => 'Commercial diagnostics, positioning, and 90-day roadmaps.', 'sort_order' => 1],
            ['slug' => 'video', 'name' => 'Video Production', 'short_label' => 'Video', 'description' => 'Brand films, showreels, and high-retention ad edits.', 'sort_order' => 2],
            ['slug' => 'graphics', 'name' => 'Brand & Design', 'short_label' => 'Brand Design', 'description' => 'Visual identities, design systems, and pitch collateral.', 'sort_order' => 3],
            ['slug' => 'development', 'name' => 'Web & App Engineering', 'short_label' => 'Engineering', 'description' => 'Custom websites, portals, e-commerce, and mobile apps.', 'sort_order' => 4],
            ['slug' => 'marketing', 'name' => 'Digital Marketing', 'short_label' => 'Marketing', 'description' => 'Paid acquisition, technical SEO, CRO, and attribution.', 'sort_order' => 5],
        ];

        foreach ($workCategories as $workCategory) {
            WorkCategory::firstOrCreate(['slug' => $workCategory['slug']], $workCategory);
        }

        $legalPages = [
            [
                'slug' => 'privacy',
                'title' => 'Privacy Policy',
                'body_markdown' => "{{company_name}} respects your privacy and handles all business inquiry data in accordance with UK GDPR and the Data Protection Act 2018.\n\n## 1. Data We Collect\n\nWhen you submit a Strategy Audit brief, we collect your name, work email, company name, optional website and phone number, selected disciplines, indicative investment range, timeline, and project brief solely to evaluate and respond to your inquiry.\n\n## 2. Confidentiality & Storage\n\nWe never sell, rent, or distribute inquiry data to third-party brokers. Records are stored securely and restricted strictly to authorized NDC consultants. You may request access to or deletion of your submission at any time by emailing [{{contact_email}}](mailto:{{contact_email}}).",
            ],
            [
                'slug' => 'terms',
                'title' => 'Terms of Service',
                'body_markdown' => "These Terms govern access to the website and advisory engagements contracted with {{company_name}} ({{office_address}}).\n\n## 1. Proposals & Statements of Work\n\nInformation published on this website describes our capabilities and representative blueprints. Every commercial engagement is formalized through a dedicated written Statement of Work (SOW) specifying scope, milestones, pricing, and delivery timelines.\n\n## 2. Intellectual Property Ownership\n\nUpon full and final settlement of invoices for an agreed milestone, all custom deliverables — including application source code, approved brand designs, and final video masters — transfer to the client entity in accordance with the signed SOW.",
            ],
            [
                'slug' => 'sla',
                'title' => 'Service Level Agreement (SLA)',
                'body_markdown' => "Our Service Level Agreement reflects our operational commitment to responsive executive communication and structured multi-team delivery.\n\n## 1. Operating Hours & Response Targets\n\nStandard operating hours are {{business_hours}}. New Strategy Audit briefs receive a consultant response within 1 business day. Active retainer clients receive prioritized status updates and scheduled weekly reviews.\n\n## 2. Revision & Quality Standards\n\nAll creative, video, and software deliverables pass internal quality review prior to client staging delivery. Revision windows and acceptance criteria are explicitly defined within each project Statement of Work.",
            ],
        ];

        foreach ($legalPages as $legalPage) {
            LegalPage::firstOrCreate(['slug' => $legalPage['slug']], $legalPage);
        }

        $processStages = [
            [
                'step_number' => '01',
                'title' => 'Discovery & Commercial Audit',
                'duration_label' => 'Days 1–7',
                'window_label' => 'Week 1',
                'home_summary' => 'We audit your commercial model, conversion funnel, creative authority, and tech stack to isolate the real bottleneck before execution begins.',
                'process_summary' => 'We listen to leadership before recommending a single deliverable. Every assumption is tested against revenue reality, customer friction, and existing analytics.',
                'outputs' => [
                    'Stakeholder & leadership diagnostic interview',
                    'Website, brand, video & ad-account audit',
                    'Competitor positioning & offer gap review',
                    'Technical architecture & hosting cost assessment',
                ],
                'sort_order' => 1,
                'is_active' => true,
            ],
            [
                'step_number' => '02',
                'title' => 'Written 90-Day Strategy Blueprint',
                'duration_label' => 'Days 8–14',
                'window_label' => 'Week 2',
                'home_summary' => 'Senior consultants deliver a written 90-day roadmap connecting strategy, video, brand design, engineering, and acquisition to clear KPIs.',
                'process_summary' => 'You receive a clear, prioritized action plan linking strategy directly to deliverables across video, graphic design, engineering, and digital marketing.',
                'outputs' => [
                    'Sequenced roadmap with clear dependencies',
                    'Fixed milestone quotes or monthly partnership scope',
                    'Defined KPIs, target conversion events & SLA commitments',
                    'Single accountable lead consultant assignment',
                ],
                'sort_order' => 2,
                'is_active' => true,
            ],
            [
                'step_number' => '03',
                'title' => 'Coordinated Multi-Team Execution',
                'duration_label' => 'Weeks 3–10',
                'window_label' => 'Weeks 3–10',
                'home_summary' => 'Our in-house editors, designers, developers, and marketers build from one shared brief — eliminating agency handoff friction and wasted spend.',
                'process_summary' => 'All five in-house teams execute from the same shared brief — so brand guides match web templates, ad copy matches landing pages, and video cuts reinforce the sales narrative.',
                'outputs' => [
                    'Weekly milestone check-ins & live preview links',
                    'Unified brand, web, video & marketing QA checklist',
                    'Structured feedback rounds with zero email chaos',
                    'Full staging review before every public launch',
                ],
                'sort_order' => 3,
                'is_active' => true,
            ],
            [
                'step_number' => '04',
                'title' => 'Measurement, Handover & Scale',
                'duration_label' => 'Ongoing Cadence',
                'window_label' => 'Ongoing',
                'home_summary' => 'Weekly executive scorecards link creative output, site performance, and paid acquisition directly to qualified commercial pipeline.',
                'process_summary' => 'Post-launch is where compounding begins. We deliver full IP ownership, train your team on admin controls, and iterate using real pipeline attribution.',
                'outputs' => [
                    'Full source-code, design & master-video handover',
                    'Admin panel walkthrough & technical documentation',
                    'Weekly marketing attribution & creative-testing loop',
                    'Quarterly strategic recalibration sessions',
                ],
                'sort_order' => 4,
                'is_active' => true,
            ],
        ];

        foreach ($processStages as $stage) {
            ProcessStage::firstOrCreate(['step_number' => $stage['step_number']], $stage);
        }

        $engagementModels = [
            [
                'code' => 'Model 01',
                'name' => 'Diagnostic Sprint',
                'cadence' => '7–10 Business Days',
                'ideal_for' => 'Leadership teams seeking commercial clarity before committing build or media budgets.',
                'includes' => [
                    'Full digital, brand, funnel & stack audit',
                    'Written 90-day sequenced growth blueprint',
                    'Prioritized budget & vendor consolidation plan',
                ],
                'default_disciplines' => ['Strategic Business Consultancy'],
                'default_budget_tier' => 'Under £2,500 (Targeted Audit / Sprint)',
                'default_timeline' => 'Immediate (Next 2 weeks)',
                'is_highlighted' => false,
                'sort_order' => 1,
                'is_active' => true,
            ],
            [
                'code' => 'Model 02',
                'name' => 'Flagship Build',
                'cadence' => '4–10 Weeks · Fixed Scope',
                'ideal_for' => 'Businesses commissioning a high-impact brand identity, website/app, or commercial launch film.',
                'includes' => [
                    'Fixed milestone schedule & transparent quote',
                    'Coordinated creative, copy & engineering delivery',
                    '100% source code, design & master-asset ownership',
                ],
                'default_disciplines' => ['Graphic Design & Brand Systems', 'Web & Mobile App Engineering'],
                'default_budget_tier' => '£7,500 – £20,000',
                'default_timeline' => 'Within 30 days',
                'is_highlighted' => false,
                'sort_order' => 2,
                'is_active' => true,
            ],
            [
                'code' => 'Model 03',
                'name' => 'Integrated Growth Partner',
                'cadence' => 'Monthly Executive Retainer',
                'ideal_for' => 'Ambitious firms replacing fragmented vendors with one dedicated 5-discipline digital department.',
                'includes' => [
                    'Dedicated lead consultant + weekly KPI governance',
                    'Ongoing video production, graphics & platform evolution',
                    'Full-funnel paid acquisition, SEO & CRO optimization',
                ],
                'default_disciplines' => [
                    'Strategic Business Consultancy',
                    'Video Production & Post-Production',
                    'Graphic Design & Brand Systems',
                    'Web & Mobile App Engineering',
                    'Full-Funnel Digital Marketing',
                ],
                'default_budget_tier' => '£20,000+ / Full Retainer',
                'default_timeline' => 'Within 30 days',
                'is_highlighted' => true,
                'sort_order' => 3,
                'is_active' => true,
            ],
        ];

        foreach ($engagementModels as $model) {
            EngagementModel::firstOrCreate(['name' => $model['name']], $model);
        }

        PublicContentCache::clear();
    }
}
