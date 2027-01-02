import React, { lazy, startTransition, Suspense, useMemo, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, Play, MessageSquare, Star, BadgeCheck } from 'lucide-react';
import SiteLayout from '../Components/SiteLayout';
import EcosystemExplorer from '../Components/EcosystemExplorer';
import OptimizedImage from '../Components/OptimizedImage';
import { ModalSkeleton } from '../Components/Skeletons';
import { ModalErrorBoundary } from '../Components/AppErrorBoundary';

const VideoModal = lazy(() => import('../Components/VideoModal'));

const DEFAULT_WORK_FILTERS = [
    { key: 'all', label: 'All Work' },
    { key: 'consultancy', label: 'Consultancy' },
    { key: 'video', label: 'Video' },
    { key: 'graphics', label: 'Brand Design' },
    { key: 'development', label: 'Engineering' },
    { key: 'marketing', label: 'Marketing' },
];

const DEFAULT_OPERATING_STAGES = [
    {
        step: '01',
        title: 'Diagnose',
        duration: 'Days 1–7',
        body: 'We audit your commercial model, conversion funnel, creative authority, and tech stack to isolate the real bottleneck before execution begins.',
    },
    {
        step: '02',
        title: 'Architect',
        duration: 'Days 8–14',
        body: 'Senior consultants deliver a written 90-day roadmap connecting strategy, video, brand design, engineering, and acquisition to clear KPIs.',
    },
    {
        step: '03',
        title: 'Execute',
        duration: 'Weeks 3–10',
        body: 'Our in-house editors, designers, developers, and marketers build from one shared brief — eliminating agency handoff friction and wasted spend.',
    },
    {
        step: '04',
        title: 'Compound',
        duration: 'Ongoing Cadence',
        body: 'Weekly executive scorecards link creative output, site performance, and paid acquisition directly to qualified commercial pipeline.',
    },
];

const DEFAULT_ENGAGEMENT_MODELS = [
    {
        code: 'Model 01',
        name: 'Diagnostic Sprint',
        cadence: '7–10 Business Days',
        budgetHint: 'Under £2,500',
        idealFor: 'Business owners who want a clear, honest plan before spending on design, code, or ads.',
        includes: [
            'Full digital, brand, funnel & stack audit',
            'Written 90-day sequenced growth blueprint',
            'Prioritized budget & vendor consolidation plan',
        ],
    },
    {
        code: 'Model 02',
        name: 'Flagship Build',
        cadence: '4–10 Weeks · Fixed Scope',
        budgetHint: '£7,500 – £20,000',
        idealFor: 'Businesses commissioning a new brand identity, website/app, or commercial launch video.',
        includes: [
            'Fixed milestone schedule & transparent quote',
            'Coordinated creative, copy & engineering delivery',
            '100% source code, design & master-asset ownership',
        ],
    },
    {
        code: 'Model 03',
        name: 'Integrated Growth Partner',
        cadence: 'Monthly Executive Retainer',
        budgetHint: '£20,000+ / Retainer',
        idealFor: 'Growing firms replacing scattered freelancers with one dedicated 5-service digital team.',
        includes: [
            'Dedicated lead consultant + weekly KPI governance',
            'Ongoing video production, graphics & platform evolution',
            'Full-funnel paid acquisition, SEO & CRO optimization',
        ],
    },
];

export default function Home({
    services = [],
    featuredWork = null,
    allWork = [],
    workCategories = [],
    processStages = [],
    engagementModels = [],
    testimonials = [],
    latestInsights = [],
}) {
    const { props } = usePage();
    const site = props.site || {};
    const [activeCategory, setActiveCategory] = useState('all');
    const [videoState, setVideoState] = useState({ open: false, title: '', url: '', poster: '' });

    const OPERATING_STAGES = useMemo(() => {
        if (!Array.isArray(processStages) || processStages.length === 0) return DEFAULT_OPERATING_STAGES;
        return processStages.map((s) => ({
            step: s.step_number,
            title: s.title,
            duration: s.duration_label,
            body: s.home_summary,
        }));
    }, [processStages]);

    const ENGAGEMENT_MODELS = useMemo(() => {
        if (!Array.isArray(engagementModels) || engagementModels.length === 0) return DEFAULT_ENGAGEMENT_MODELS;
        return engagementModels.map((m) => ({
            code: m.code,
            name: m.name,
            cadence: m.cadence,
            budgetHint: m.default_budget_tier || '',
            idealFor: m.ideal_for,
            includes: m.includes || [],
            isHighlighted: Boolean(m.is_highlighted),
        }));
    }, [engagementModels]);

    const WORK_FILTERS = useMemo(() => {
        if (!Array.isArray(workCategories) || workCategories.length === 0) return DEFAULT_WORK_FILTERS;
        return [
            { key: 'all', label: 'All Work' },
            ...workCategories.map((c) => ({
                key: c.slug,
                label: c.short_label || c.name,
            })),
        ];
    }, [workCategories]);

    const workLimit = Math.max(2, Math.min(6, Number(site.homepage_work_limit) || 4));

    const effectiveFeaturedWork = useMemo(() => {
        if (Array.isArray(featuredWork)) return featuredWork;
        const flagged = allWork.filter((item) => item.is_featured);
        return flagged.length > 0 ? flagged : allWork.slice(0, workLimit);
    }, [featuredWork, allWork, workLimit]);

    const visibleWork = useMemo(() => {
        const pool = activeCategory === 'all' ? effectiveFeaturedWork : allWork;
        if (activeCategory === 'all') return pool.slice(0, workLimit);
        return pool.filter((item) => item.category === activeCategory).slice(0, workLimit);
    }, [activeCategory, effectiveFeaturedWork, allWork, workLimit]);

    const leadProject = visibleWork[0] || null;
    const secondaryProjects = visibleWork.slice(1);

    const companyNumber = site.company_number || '15349586';
    const availability = site.availability_label || 'Accepting Q1 2027 Advisory Partners';
    const whatsappLink = site.whatsapp_link || 'https://wa.me/447449728800';
    const showreelUrl = site.showreel_url || '';
    const heroLocationLabel = site.hero_location_label || 'Newcastle Upon Tyne, UK';
    const heroImagePath = site.hero_image_path || '/images/ndc/hero-boardroom.webp';
    const heroPrefix = site.hero_headline_prefix || 'Strategy';
    const heroEmphasis = site.hero_headline_emphasis || 'first.';
    const heroSuffix = site.hero_headline_suffix || 'Brand, video, web & marketing in one team.';
    const heroSubcopy =
        site.hero_subcopy ||
        'We help businesses grow with one dedicated UK team — combining business advice, video editing, brand design, website & app development, and online marketing under one roof.';
    const heroCtaLabel = site.hero_cta_label || 'Book Free Audit';
    const heroSecondaryCtaLabel = site.hero_secondary_cta_label || 'Explore our 5 services';
    const heroGlassTitle = site.hero_glass_title || 'Strategy, Creative, Web & Marketing';
    const heroGlassSubtitle = site.hero_glass_subtitle || 'One UK team supporting local & international businesses';
    const heroShowcaseLabel = site.hero_showcase_label || 'Watch Showcase';
    const heroProofItems = useMemo(() => {
        const fallback = [
            { value: '5 Teams', label: 'Strategy to Marketing' },
            { value: 'UK Ltd', label: 'Registered UK Company' },
            { value: '100% Yours', label: 'Full Code & Asset Ownership' },
        ];
        if (typeof site.hero_proof_items_json !== 'string' || site.hero_proof_items_json.trim() === '') return fallback;
        try {
            const parsed = JSON.parse(site.hero_proof_items_json);
            return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
        } catch {
            return fallback;
        }
    }, [site.hero_proof_items_json]);

    const parseLines = (raw, fallback) => {
        if (typeof raw !== 'string' || raw.trim() === '') return fallback;
        const lines = raw.split('\n').map((s) => s.trim()).filter(Boolean);
        return lines.length > 0 ? lines : fallback;
    };

    const mandateEyebrow = site.mandate_eyebrow || 'Why One Team';
    const mandateHeading =
        site.mandate_heading || 'Working with five separate agencies slows you down. One team keeps everything aligned.';
    const mandateSubcopy =
        site.mandate_subcopy ||
        'When different freelancers handle your logo, website, videos, and ads separately, you waste time coordinating them. With NDC, one dedicated team plans and builds everything together.';
    const fragmentedHeading = site.mandate_fragmented_heading || 'Hiring Separate Agencies';
    const fragmentedBullets = parseLines(site.mandate_fragmented_bullets, [
        "Plans that don't match what designers and developers actually build",
        'Video editors and ad managers working without shared goals',
        'Websites that look disconnected from your brand and fail to bring inquiries',
    ]);
    const ndcModelHeading = site.mandate_ndc_heading || 'Working With Nasir Digital';
    const ndcModelBullets = parseLines(site.mandate_ndc_bullets, [
        'Every project starts with a clear, honest review of what your business needs',
        'Video, design, web/app, and marketing teams work together from one plan',
        'One UK-registered partner accountable for real leads and results',
    ]);
    const disciplinesEyebrow = site.disciplines_eyebrow || 'Our 5 In-House Services';
    const disciplinesHeading = site.disciplines_heading || 'Everything your business needs online — handled by one team.';
    const disciplinesLinkLabel = site.disciplines_link_label || 'Compare all services';
    const workEyebrow = site.work_eyebrow || 'Example Projects';
    const workHeading = site.work_heading || 'See how we plan, design, build, and grow businesses.';
    const workSubcopy = site.work_subcopy || 'Project blueprints showing how our five teams work together across strategy, video, design, websites, and marketing.';
    const workLinkLabel = site.work_link_label || 'View all work';
    const processEyebrow = site.process_eyebrow || 'How We Work';
    const processHeading = site.process_heading || 'Four simple steps from first call to measurable growth.';
    const processLinkLabel = site.process_link_label || 'See full process';
    const modelsEyebrow = site.models_eyebrow || 'Ways to Work Together';
    const modelsHeading = site.models_heading || 'Three clear options — start small or go all-in.';
    const modelsSubcopy = site.models_subcopy || 'Every option starts with a free discovery call and a clear written quote before you spend anything.';
    const testimonialsEyebrow = site.testimonials_eyebrow || 'Client Feedback';
    const testimonialsHeading = site.testimonials_heading || 'What business owners say about working with us.';
    const insightsEyebrow = site.insights_eyebrow || 'Guides & Insights';
    const insightsHeading = site.insights_heading || 'Practical advice from our team.';
    const insightsLinkLabel = site.insights_link_label || 'All articles';
    const closingEyebrow = site.closing_eyebrow || 'Start With a Free Review';
    const closingHeading =
        site.closing_heading || "Not sure where to start? Let's review your business together.";
    const closingSubcopy =
        site.closing_subcopy ||
        'Send a quick 90-second brief — completely free, no obligation. A senior consultant will review your website and reply within one business day.';
    const seoTitle =
        site.default_seo_title || 'Nasir Digital Consultancy (NDC) — Strategic Digital Consultancy & Integrated Execution';

    const openShowreel = () => {
        setVideoState({
            open: true,
            title: 'NDC Production & Advisory Showcase',
            url: showreelUrl,
            poster: '/images/ndc/pillar-video.webp',
        });
    };

    return (
        <SiteLayout headerTone="dark">
            <Head title={seoTitle} />

            {/* 1. SCULPTURAL ARCHITECTURAL HERO */}
            <section className="bg-obsidian text-[#F7F8F6] border-b border-white/10 lg:min-h-[calc(100vh-72px)] flex flex-col justify-center">
                <div className="ndc-container py-10 lg:py-14">
                    {/* Top Architectural Metadata Rail */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-6 mb-8 lg:mb-11 border-b border-white/10 text-[12px] text-[#A1AAB5]">
                        <span>{heroLocationLabel} · Company No. {companyNumber}</span>
                        <span className="inline-flex items-center gap-2 text-[#F7F8F6]">
                            <span className="w-1.5 h-1.5 rounded-full bg-brass" />
                            {availability}
                        </span>
                    </div>

                    {/* Flush Top-to-Bottom Asymmetric Editorial Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                        <div className="lg:col-span-6 flex flex-col justify-between space-y-10">
                            <div className="space-y-6">
                                <h1 className="ndc-hero-enter font-display text-[44px] sm:text-[54px] lg:text-[64px] font-normal leading-[1.03] tracking-[-0.025em] text-[#F7F8F6]">
                                    {heroPrefix} <span className="italic text-brass-soft">{heroEmphasis}</span> {heroSuffix}
                                </h1>

                                <p className="text-[17px] leading-[1.65] text-[#A1AAB5] max-w-[52ch]">
                                    {heroSubcopy}
                                </p>

                                <div className="space-y-3 pt-2">
                                    <div className="flex flex-wrap items-center gap-6">
                                        <Link
                                            href="/audit"
                                            className="ndc-press inline-flex items-center justify-center gap-2 bg-brass text-obsidian px-7 py-3.5 rounded-[2px] text-[14px] font-semibold hover:bg-brass-soft"
                                        >
                                            {heroCtaLabel}
                                            <ArrowUpRight className="w-4 h-4" />
                                        </Link>
                                        <Link
                                            href="/capabilities"
                                            className="ndc-underline-link text-[14px] font-medium text-[#F7F8F6] hover:text-brass-soft"
                                        >
                                            {heroSecondaryCtaLabel}
                                            <ArrowRight className="w-4 h-4" />
                                        </Link>
                                    </div>
                                    <p className="text-[12.5px] text-[#A1AAB5]">
                                        Free initial review &amp; intro call · No obligation · Reply within 1 business day
                                    </p>
                                </div>
                            </div>

                            {/* Bottom Architectural Proof Ledger */}
                            <div className="pt-6 border-t border-white/10 grid grid-cols-3 gap-4 sm:gap-6 text-[13px]">
                                {heroProofItems.map((proof, idx) => (
                                    <div key={idx}>
                                        <p className="font-display text-xl sm:text-2xl text-[#F7F8F6]">{proof.value}</p>
                                        <p className="text-[#A1AAB5] text-[12px] mt-0.5">{proof.label}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Right: Full-Height Editorial Frame with Apple-Style Floating Glass Bar */}
                        <div className="lg:col-span-6">
                            <div className="relative group h-full aspect-[3/2] lg:aspect-auto lg:min-h-[520px] overflow-hidden border border-white/15 bg-[#161B22]">
                                <OptimizedImage
                                    src={heroImagePath}
                                    alt="Nasir Digital Consultancy executive strategy boardroom in natural British daylight"
                                    width="1248"
                                    height="832"
                                    sizes="(min-width: 1024px) 50vw, 100vw"
                                    priority
                                    className="w-full h-full object-cover ndc-img-zoom"
                                />
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-obsidian/85 via-obsidian/35 to-transparent"
                                />
                                <div className="ndc-glass absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5 bg-obsidian/72 backdrop-blur-md border border-white/15 px-5 py-3.5 flex items-center justify-between gap-4">
                                    <div className="min-w-0">
                                        <p className="text-[13px] font-medium text-[#F7F8F6] truncate">
                                            {heroGlassTitle}
                                        </p>
                                        <p className="text-[12px] text-[#A1AAB5] truncate">
                                            {heroGlassSubtitle}
                                        </p>
                                    </div>
                                    {showreelUrl && (
                                        <button
                                            type="button"
                                            onClick={openShowreel}
                                            className="ndc-press inline-flex items-center gap-2 text-[12px] font-semibold text-[#F7F8F6] hover:text-brass-soft shrink-0 cursor-pointer"
                                        >
                                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-brass text-obsidian">
                                                <Play className="w-3.5 h-3.5 ml-0.5" />
                                            </span>
                                            <span className="hidden sm:inline">{heroShowcaseLabel}</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. THE INTEGRATED MANDATE — TIGHT SWISS HAIRLINE LEDGER */}
            <section className="ndc-cv-auto bg-[#F7F8F6] py-16 md:py-20 border-b border-[#E3E6E2]">
                <div className="ndc-container space-y-12">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
                        <div className="lg:col-span-7 space-y-3">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-forest">
                                {mandateEyebrow}
                            </p>
                            <h2 className="font-display text-3xl sm:text-4xl md:text-[44px] leading-[1.08] tracking-[-0.02em] text-[#0E1116]">
                                {mandateHeading}
                            </h2>
                        </div>
                        <div className="lg:col-span-5">
                            <p className="text-[15.5px] leading-[1.68] text-[#47505B]">
                                {mandateSubcopy}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 border-t border-[#E3E6E2]">
                        <div className="py-8 md:pr-10 border-b md:border-b-0 md:border-r border-[#E3E6E2] space-y-4">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#47505B]">
                                {fragmentedHeading}
                            </p>
                            <ul className="space-y-3 text-[15px] text-[#47505B]">
                                {fragmentedBullets.map((line, idx) => (
                                    <li key={idx} className="flex gap-3">
                                        <span className="text-[#A1AAB5]">—</span>
                                        <span>{line}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="py-8 md:pl-10 space-y-4">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-forest">
                                {ndcModelHeading}
                            </p>
                            <ul className="space-y-3 text-[15px] text-[#0E1116]">
                                {ndcModelBullets.map((line, idx) => (
                                    <li key={idx} className="flex gap-3">
                                        <span className="text-brass font-semibold">{String(idx + 1).padStart(2, '0')}</span>
                                        <span>{line}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. SIGNATURE INTERACTIVE SHOWCASE: FIVE IN-HOUSE DISCIPLINES */}
            <section className="ndc-cv-auto bg-white py-16 md:py-22 border-b border-[#E3E6E2]">
                <div className="ndc-container space-y-10">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                        <div className="space-y-3 max-w-2xl">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-forest">
                                {disciplinesEyebrow}
                            </p>
                            <h2 className="font-display text-3xl sm:text-4xl md:text-[44px] leading-[1.08] tracking-[-0.02em] text-[#0E1116]">
                                {disciplinesHeading}
                            </h2>
                        </div>
                        <Link
                            href="/capabilities"
                            className="ndc-underline-link text-[14px] font-semibold text-forest shrink-0"
                        >
                            {disciplinesLinkLabel}
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>

                    <EcosystemExplorer services={services} onWatchShowreel={openShowreel} />
                </div>
            </section>

            {/* 4. SELECTED WORK & EXECUTION ARCHITECTURE (ZERO IMAGE RECYCLING) */}
            <section className="ndc-cv-auto bg-obsidian text-[#F7F8F6] py-16 md:py-22 border-b border-white/10">
                <div className="ndc-container space-y-10">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                        <div className="space-y-3 max-w-2xl">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-brass">
                                {workEyebrow}
                            </p>
                            <h2 className="font-display text-3xl sm:text-4xl md:text-[44px] leading-[1.08] tracking-[-0.02em]">
                                {workHeading}
                            </h2>
                            <p className="text-[14px] text-[#A1AAB5]">
                                {workSubcopy}
                            </p>
                        </div>
                        <Link
                            href="/work"
                            className="ndc-underline-link text-[14px] font-semibold text-[#F7F8F6] shrink-0"
                        >
                            {workLinkLabel}
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>

                    <div className="flex flex-wrap gap-2 border-b border-white/10 pb-6">
                        {WORK_FILTERS.map((filter) => {
                            const active = activeCategory === filter.key;
                            return (
                                <button
                                    key={filter.key}
                                    type="button"
                                    onClick={() => startTransition(() => setActiveCategory(filter.key))}
                                    className={`ndc-press px-4 py-2 text-[13px] font-medium rounded-[2px] border cursor-pointer ${
                                        active
                                            ? 'bg-[#C6923A] text-[#0E1116] border-[#C6923A]'
                                            : 'bg-transparent text-[#A1AAB5] border-white/15 hover:text-[#F7F8F6] hover:border-white/35'
                                    }`}
                                >
                                    {filter.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Lead Featured Asymmetric 12-Col Editorial Card */}
                    {leadProject && (
                        <article className="group grid grid-cols-1 lg:grid-cols-12 border border-white/10 bg-[#161B22] hover:border-[#C6923A]/45 transition-colors overflow-hidden">
                            <div className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto overflow-hidden bg-[#0E1116]">
                                <OptimizedImage
                                    src={leadProject.thumbnail_path || '/images/ndc/work-brand-system.webp'}
                                    alt={leadProject.title}
                                    width="1248"
                                    height="832"
                                    sizes="(min-width: 1024px) 58vw, 100vw"
                                    placeholder
                                    className="w-full h-full object-cover ndc-img-zoom"
                                />
                                {leadProject.video_url && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setVideoState({
                                                open: true,
                                                title: leadProject.title,
                                                url: leadProject.video_url,
                                                poster: leadProject.thumbnail_path,
                                            })
                                        }
                                        className="ndc-press ndc-glass absolute bottom-4 left-4 inline-flex items-center gap-2 bg-[#0E1116]/82 backdrop-blur-md text-[#F7F8F6] border border-white/20 px-4 py-2 rounded-[2px] text-[12px] font-semibold hover:bg-[#C6923A] hover:text-[#0E1116] cursor-pointer"
                                    >
                                        <Play className="w-3.5 h-3.5" />
                                        Watch Preview
                                    </button>
                                )}
                            </div>
                            <div className="lg:col-span-5 p-7 md:p-10 flex flex-col justify-between space-y-6">
                                <div className="space-y-4">
                                    <p className="text-[12px] font-medium text-[#C6923A]">
                                        {leadProject.client_sector}
                                    </p>
                                    <h3 className="font-display text-2xl sm:text-3xl leading-[1.15] text-[#F7F8F6]">
                                        <Link href={`/work/${leadProject.slug}`} className="hover:text-[#D9AC5B] transition-colors">
                                            {leadProject.title}
                                        </Link>
                                    </h3>
                                    <p className="text-[15px] leading-relaxed text-[#A1AAB5]">
                                        {leadProject.summary}
                                    </p>
                                </div>

                                <div className="space-y-5">
                                    {leadProject.metrics && leadProject.metrics.length > 0 && (
                                        <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/10">
                                            {leadProject.metrics.slice(0, 3).map((m) => (
                                                <div key={m.label}>
                                                    <p className="font-display text-xl text-[#F7F8F6]">{m.value}</p>
                                                    <p className="text-[11px] text-[#A1AAB5] mt-0.5">{m.label}</p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                                        <p className="text-[12px] text-[#A1AAB5] leading-snug">
                                            {(leadProject.disciplines || []).join(' · ')}
                                        </p>
                                        <Link
                                            href={`/work/${leadProject.slug}`}
                                            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#F7F8F6] hover:text-[#C6923A] shrink-0"
                                        >
                                            View project
                                            <ArrowUpRight className="w-4 h-4" />
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </article>
                    )}

                    {/* Secondary Editorial Grid (Quiet Typographic Metadata — Zero Pill Clutter) */}
                    {secondaryProjects.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {secondaryProjects.map((item) => (
                                <article
                                    key={item.slug}
                                    className="group ndc-card-lift bg-[#161B22] border border-white/10 hover:border-[#C6923A]/45 flex flex-col overflow-hidden"
                                >
                                    <div className="relative aspect-[3/2] overflow-hidden bg-[#0E1116]">
                                        <OptimizedImage
                                            src={item.thumbnail_path || '/images/ndc/work-digital-platform.webp'}
                                            alt={item.title}
                                            width="1248"
                                            height="832"
                                            sizes="(min-width: 768px) 33vw, 100vw"
                                            placeholder
                                            className="w-full h-full object-cover ndc-img-zoom"
                                        />
                                        {item.video_url && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setVideoState({
                                                        open: true,
                                                        title: item.title,
                                                        url: item.video_url,
                                                        poster: item.thumbnail_path,
                                                    })
                                                }
                                                aria-label={`Play preview for ${item.title}`}
                                                className="ndc-press ndc-glass absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-[#0E1116]/82 backdrop-blur-md text-[#F7F8F6] border border-white/20 px-3 py-1.5 rounded-[2px] text-[11px] font-semibold hover:bg-[#C6923A] hover:text-[#0E1116] cursor-pointer"
                                            >
                                                <Play className="w-3 h-3" />
                                                Reel
                                            </button>
                                        )}
                                    </div>
                                    <div className="p-6 flex flex-col justify-between flex-1 space-y-5">
                                        <div className="space-y-2.5">
                                            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#C6923A]">
                                                {item.client_sector}
                                            </p>
                                            <h3 className="font-display text-[22px] leading-snug text-[#F7F8F6]">
                                                <Link href={`/work/${item.slug}`} className="hover:text-[#D9AC5B] transition-colors">
                                                    {item.title}
                                                </Link>
                                            </h3>
                                            <p className="text-[14px] leading-relaxed text-[#A1AAB5]">
                                                {item.summary}
                                            </p>
                                        </div>

                                        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                                            <span className="text-[12px] text-[#A1AAB5] truncate">
                                                {(item.disciplines || []).slice(0, 2).join(' · ')}
                                            </span>
                                            <Link
                                                href={`/work/${item.slug}`}
                                                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#F7F8F6] hover:text-[#C6923A] shrink-0"
                                            >
                                                View
                                                <ArrowUpRight className="w-3.5 h-3.5" />
                                            </Link>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* 5. OPERATING CADENCE & ENGAGEMENT MODELS (PIXEL-ALIGNED BASELINES) */}
            <section className="ndc-cv-auto bg-[#F7F8F6] py-16 md:py-22">
                <div className="ndc-container space-y-16">
                    {/* 4-Stage Operating Cadence */}
                    <div className="space-y-10">
                        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                            <div className="space-y-3 max-w-2xl">
                                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-forest">
                                    {processEyebrow}
                                </p>
                                <h2 className="font-display text-3xl sm:text-4xl md:text-[44px] leading-[1.08] tracking-[-0.02em] text-[#0E1116]">
                                    {processHeading}
                                </h2>
                            </div>
                            <Link
                                href="/process"
                                className="ndc-underline-link text-[14px] font-semibold text-forest shrink-0"
                            >
                                {processLinkLabel}
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#E3E6E2] bg-white">
                            {OPERATING_STAGES.map((stage) => (
                                <div
                                    key={stage.step}
                                    className="p-7 border-r border-b border-[#E3E6E2] space-y-4 min-w-0"
                                >
                                    <div className="flex items-baseline justify-between gap-2">
                                        <span className="font-display text-3xl text-forest shrink-0">{stage.step}</span>
                                        <span className="text-[12px] font-medium text-[#47505B] text-right">{stage.duration}</span>
                                    </div>
                                    <h3 className="font-display text-[22px] leading-snug text-[#0E1116]">
                                        {stage.title}
                                    </h3>
                                    <p className="text-[14px] leading-[1.65] text-[#47505B]">{stage.body}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Three Engagement Models */}
                    <div className="space-y-8 pt-4 border-t border-[#E3E6E2]">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                            <div className="space-y-2">
                                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-forest">
                                    {modelsEyebrow}
                                </p>
                                <h3 className="font-display text-3xl text-[#0E1116]">
                                    {modelsHeading}
                                </h3>
                            </div>
                            <p className="text-[14px] text-[#47505B] max-w-md">
                                {modelsSubcopy}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {ENGAGEMENT_MODELS.map((model, idx) => {
                                const isPartner = model.isHighlighted !== undefined ? model.isHighlighted : idx === 2;
                                return (
                                    <div
                                        key={model.name}
                                        className={`p-8 border flex flex-col justify-between space-y-7 ${
                                            isPartner
                                                ? 'bg-[#12352C] text-[#F7F8F6] border-[#12352C]'
                                                : 'bg-white text-[#0E1116] border-[#E3E6E2]'
                                        }`}
                                    >
                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between text-[12px]">
                                                <span className="font-semibold uppercase tracking-[0.1em] text-[#C6923A]">
                                                    {model.code}
                                                </span>
                                                <span className={isPartner ? 'text-[#D6DDD9]' : 'text-[#47505B]'}>
                                                    {model.cadence}
                                                </span>
                                            </div>
                                            <h4 className="font-display text-2xl sm:text-[26px] leading-snug">
                                                {model.name}
                                            </h4>
                                            <p
                                                className={`text-[14px] leading-relaxed ${
                                                    isPartner ? 'text-[#D6DDD9]' : 'text-[#47505B]'
                                                }`}
                                            >
                                                {model.idealFor}
                                            </p>
                                            {model.budgetHint && (
                                                <p
                                                    className={`text-[12.5px] font-semibold ${
                                                        isPartner ? 'text-[#D9AC5B]' : 'text-[#12352C]'
                                                    }`}
                                                >
                                                    Typical range: {model.budgetHint}
                                                </p>
                                            )}
                                            <ul
                                                className={`pt-4 border-t space-y-2.5 text-[14px] ${
                                                    isPartner
                                                        ? 'border-white/15 text-[#E6ECE9]'
                                                        : 'border-[#E3E6E2] text-[#0E1116]'
                                                }`}
                                            >
                                                {model.includes.map((line) => (
                                                    <li key={line} className="flex gap-2.5">
                                                        <span className="text-[#C6923A]">—</span>
                                                        <span>{line}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>

                                        <Link
                                            href={`/audit?model=${encodeURIComponent(model.name)}`}
                                            className={`ndc-press inline-flex items-center justify-between px-5 py-3 rounded-[2px] text-[13px] font-semibold ${
                                                isPartner
                                                    ? 'bg-[#C6923A] text-[#0E1116] hover:bg-[#D9AC5B]'
                                                    : 'bg-[#0E1116] text-[#F7F8F6] hover:bg-[#12352C]'
                                            }`}
                                        >
                                            <span>Start {model.name}</span>
                                            <ArrowUpRight className="w-4 h-4" />
                                        </Link>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </section>

            {/* 5B. VERIFIED CLIENT TESTIMONIALS (Renders ONLY when verified + published endorsements exist) */}
            {testimonials.length > 0 && (
                <section className="ndc-cv-auto bg-white py-16 md:py-22 border-t border-[#E3E6E2]">
                    <div className="ndc-container space-y-10">
                        <div className="space-y-3 max-w-2xl">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-forest">
                                {testimonialsEyebrow}
                            </p>
                            <h2 className="font-display text-3xl sm:text-4xl leading-[1.1] tracking-[-0.02em] text-[#0E1116]">
                                {testimonialsHeading}
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {testimonials.slice(0, 6).map((item) => (
                                <blockquote
                                    key={item.id}
                                    className="bg-[#F7F8F6] border border-[#E3E6E2] p-7 flex flex-col justify-between space-y-6"
                                >
                                    <div className="space-y-4">
                                        {item.rating && (
                                            <div className="flex items-center gap-1 text-[#C6923A]" aria-label={`Rated ${item.rating} out of 5`}>
                                                {Array.from({ length: item.rating }).map((_, idx) => (
                                                    <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                                                ))}
                                            </div>
                                        )}
                                        <p className="font-display text-[19px] leading-[1.5] text-[#0E1116]">
                                            &ldquo;{item.content}&rdquo;
                                        </p>
                                    </div>

                                    <footer className="pt-4 border-t border-[#E3E6E2] flex items-center gap-3">
                                        {item.avatar_path && (
                                            <OptimizedImage
                                                src={item.avatar_path}
                                                alt={`${item.client_name}, ${item.company_name}`}
                                                width="40"
                                                height="40"
                                                sizes="40px"
                                                placeholder
                                                pictureClassName="shrink-0"
                                                className="w-10 h-10 rounded-full object-cover border border-[#E3E6E2] shrink-0"
                                            />
                                        )}
                                        <div className="min-w-0">
                                            <p className="text-[14px] font-semibold text-[#0E1116] flex items-center gap-1.5">
                                                <span className="truncate">{item.client_name}</span>
                                                <BadgeCheck className="w-3.5 h-3.5 text-[#12352C] shrink-0" aria-label="Verified client" />
                                            </p>
                                            <p className="text-[12px] text-[#47505B] truncate">
                                                {item.client_designation}, {item.company_name}
                                            </p>
                                        </div>
                                    </footer>
                                </blockquote>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* 5C. LATEST EXECUTIVE INSIGHTS (Renders ONLY when enabled AND published articles exist) */}
            {latestInsights.length > 0 && (
                <section className="ndc-cv-auto bg-[#F7F8F6] py-16 md:py-22 border-t border-[#E3E6E2]">
                    <div className="ndc-container space-y-10">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                            <div className="space-y-2">
                                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-forest">
                                    {insightsEyebrow}
                                </p>
                                <h2 className="font-display text-3xl sm:text-4xl leading-[1.1] tracking-[-0.02em] text-[#0E1116]">
                                    {insightsHeading}
                                </h2>
                            </div>
                            <Link
                                href="/insights"
                                className="ndc-underline-link text-[14px] font-semibold text-forest shrink-0"
                            >
                                {insightsLinkLabel}
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {latestInsights.map((post) => (
                                <article
                                    key={post.id}
                                    className="bg-white border border-[#E3E6E2] p-6 flex flex-col justify-between space-y-5 hover:border-[#0E1116]/35 transition-colors"
                                >
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2 text-[11.5px] text-[#5B6470]">
                                            {post.category && (
                                                <span className="font-semibold uppercase tracking-[0.1em] text-[#12352C]">
                                                    {post.category.name}
                                                </span>
                                            )}
                                            <span>·</span>
                                            <span>{post.reading_time_minutes || 1} min read</span>
                                        </div>
                                        <h3 className="font-display text-2xl leading-snug text-[#0E1116]">
                                            <Link href={`/insights/${post.slug}`} className="hover:text-[#12352C]">
                                                {post.title}
                                            </Link>
                                        </h3>
                                        <p className="text-[14px] text-[#47505B] leading-relaxed line-clamp-3">
                                            {post.excerpt}
                                        </p>
                                    </div>
                                    <Link
                                        href={`/insights/${post.slug}`}
                                        className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#12352C] hover:text-[#C6923A]"
                                    >
                                        Read brief
                                        <ArrowUpRight className="w-3.5 h-3.5" />
                                    </Link>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* 6. SCULPTURAL CLOSING MANDATE (PROPORTIONED BUTTONS) */}
            <section className="ndc-cv-auto bg-forest text-[#F7F8F6] py-16 md:py-20">
                <div className="ndc-container">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
                        <div className="space-y-4 max-w-2xl">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-brass">
                                {closingEyebrow}
                            </p>
                            <h2 className="font-display text-3xl sm:text-4xl md:text-[46px] leading-[1.08] tracking-[-0.02em]">
                                {closingHeading}
                            </h2>
                            <p className="text-[16px] leading-relaxed text-[#D6DDD9]">
                                {closingSubcopy}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3.5 shrink-0">
                            <Link
                                href="/audit"
                                className="ndc-press inline-flex items-center justify-center gap-2 bg-brass text-obsidian px-7 py-3.5 rounded-[2px] text-[14px] font-semibold hover:bg-brass-soft"
                            >
                                {heroCtaLabel}
                                <ArrowUpRight className="w-4 h-4" />
                            </Link>
                            <a
                                href={whatsappLink}
                                target="_blank"
                                rel="noreferrer"
                                className="ndc-press inline-flex items-center justify-center gap-2 border border-white/25 text-[#F7F8F6] px-6 py-3.5 rounded-[2px] text-[14px] font-medium hover:bg-white/10"
                            >
                                <MessageSquare className="w-4 h-4 text-[#C6923A]" />
                                WhatsApp Us
                            </a>
                        </div>
                    </div>
                </div>
            </section>

            {videoState.open && (
                <ModalErrorBoundary tone="dark" onClose={() => setVideoState((prev) => ({ ...prev, open: false }))}>
                    <Suspense fallback={<ModalSkeleton variant="video" label="Loading video showcase..." />}>
                        <VideoModal
                            isOpen={videoState.open}
                            onClose={() => setVideoState((prev) => ({ ...prev, open: false }))}
                            title={videoState.title}
                            videoUrl={videoState.url}
                            poster={videoState.poster}
                        />
                    </Suspense>
                </ModalErrorBoundary>
            )}
        </SiteLayout>
    );
}
