import React, { lazy, startTransition, Suspense, useMemo, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, Play, MessageSquare, Star, BadgeCheck } from 'lucide-react';
import SiteLayout from '../Components/SiteLayout';
import EcosystemExplorer from '../Components/EcosystemExplorer';
import OptimizedImage from '../Components/OptimizedImage';
import { ModalSkeleton } from '../Components/Skeletons';
import { ModalErrorBoundary } from '../Components/AppErrorBoundary';

const VideoModal = lazy(() => import('../Components/VideoModal'));

const WORK_FILTERS = [
    { key: 'all', label: 'All Work' },
    { key: 'consultancy', label: 'Consultancy' },
    { key: 'video', label: 'Video' },
    { key: 'graphics', label: 'Brand Design' },
    { key: 'development', label: 'Engineering' },
    { key: 'marketing', label: 'Marketing' },
];

const OPERATING_STAGES = [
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

const ENGAGEMENT_MODELS = [
    {
        code: 'Model 01',
        name: 'Diagnostic Sprint',
        cadence: '7–10 Business Days',
        idealFor: 'Leadership teams seeking commercial clarity before committing build or media budgets.',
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
        idealFor: 'Businesses commissioning a high-impact brand identity, website/app, or commercial launch film.',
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
        idealFor: 'Ambitious firms replacing fragmented vendors with one dedicated 5-discipline digital department.',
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
    testimonials = [],
    latestInsights = [],
}) {
    const { props } = usePage();
    const site = props.site || {};
    const [activeCategory, setActiveCategory] = useState('all');
    const [videoState, setVideoState] = useState({ open: false, title: '', url: '', poster: '' });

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
    const heroPrefix = site.hero_headline_prefix || 'Strategy';
    const heroEmphasis = site.hero_headline_emphasis || 'first.';
    const heroSuffix = site.hero_headline_suffix || 'Everything digital, built in-house.';
    const heroSubcopy =
        site.hero_subcopy ||
        'Nasir Digital Consultancy diagnoses what holds your business back — then unites dedicated video editors, graphic designers, software engineers, and marketers under one accountable UK-registered firm.';
    const heroCtaLabel = site.hero_cta_label || 'Book Strategy Audit';
    const mandateHeading =
        site.mandate_heading || 'Five disconnected vendors create drag. One consultancy creates leverage.';
    const mandateSubcopy =
        site.mandate_subcopy ||
        'When a strategist, video editor, graphic designer, web developer, and ad buyer work in silos, leadership absorbs the coordination tax. NDC governs every craft from one written diagnosis.';
    const closingHeading =
        site.closing_heading || 'Ready for one accountable partner to diagnose and build?';
    const closingSubcopy =
        site.closing_subcopy ||
        'Submit a 90-second Strategy Audit brief. A senior consultant reviews your business beforehand and replies within one business day.';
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
            <section className="bg-[#0E1116] text-[#F7F8F6] border-b border-white/10 lg:min-h-[calc(100vh-72px)] flex flex-col justify-center">
                <div className="ndc-container py-10 lg:py-14">
                    {/* Top Architectural Metadata Rail */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-6 mb-8 lg:mb-11 border-b border-white/10 text-[12px] text-[#A1AAB5]">
                        <span>Newcastle Upon Tyne, UK · Company No. {companyNumber}</span>
                        <span className="inline-flex items-center gap-2 text-[#F7F8F6]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#C6923A]" />
                            {availability}
                        </span>
                    </div>

                    {/* Flush Top-to-Bottom Asymmetric Editorial Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                        <div className="lg:col-span-6 flex flex-col justify-between space-y-10">
                            <div className="space-y-6">
                                <h1 className="ndc-hero-enter font-display text-[44px] sm:text-[54px] lg:text-[64px] font-normal leading-[1.03] tracking-[-0.025em] text-[#F7F8F6]">
                                    {heroPrefix} <span className="italic text-[#D9AC5B]">{heroEmphasis}</span> {heroSuffix}
                                </h1>

                                <p className="text-[17px] leading-[1.65] text-[#A1AAB5] max-w-[52ch]">
                                    {heroSubcopy}
                                </p>

                                <div className="flex flex-wrap items-center gap-6 pt-2">
                                    <Link
                                        href="/audit"
                                        className="ndc-press inline-flex items-center justify-center gap-2 bg-[#C6923A] text-[#0E1116] px-7 py-3.5 rounded-[2px] text-[14px] font-semibold hover:bg-[#D9AC5B]"
                                    >
                                        {heroCtaLabel}
                                        <ArrowUpRight className="w-4 h-4" />
                                    </Link>
                                    <Link
                                        href="/capabilities"
                                        className="ndc-underline-link text-[14px] font-medium text-[#F7F8F6] hover:text-[#D9AC5B]"
                                    >
                                        Explore five disciplines
                                        <ArrowRight className="w-4 h-4" />
                                    </Link>
                                </div>
                            </div>

                            {/* Bottom Architectural Proof Ledger */}
                            <div className="pt-6 border-t border-white/10 grid grid-cols-3 gap-4 sm:gap-6 text-[13px]">
                                <div>
                                    <p className="font-display text-xl sm:text-2xl text-[#F7F8F6]">5 Teams</p>
                                    <p className="text-[#A1AAB5] text-[12px] mt-0.5">Strategy to Marketing</p>
                                </div>
                                <div>
                                    <p className="font-display text-xl sm:text-2xl text-[#F7F8F6]">UK Ltd</p>
                                    <p className="text-[#A1AAB5] text-[12px] mt-0.5">England &amp; Wales Reg.</p>
                                </div>
                                <div>
                                    <p className="font-display text-xl sm:text-2xl text-[#F7F8F6]">100% IP</p>
                                    <p className="text-[#A1AAB5] text-[12px] mt-0.5">Code, Brand &amp; Masters</p>
                                </div>
                            </div>
                        </div>

                        {/* Right: Full-Height Editorial Frame with Apple-Style Floating Glass Bar */}
                        <div className="lg:col-span-6">
                            <div className="relative group h-full aspect-[3/2] lg:aspect-auto lg:min-h-[520px] overflow-hidden border border-white/15 bg-[#161B22]">
                                <OptimizedImage
                                    src="/images/ndc/hero-boardroom.webp"
                                    alt="Nasir Digital Consultancy executive strategy boardroom in natural British daylight"
                                    width="1248"
                                    height="832"
                                    sizes="(min-width: 1024px) 50vw, 100vw"
                                    priority
                                    className="w-full h-full object-cover ndc-img-zoom"
                                />
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#0E1116]/85 via-[#0E1116]/35 to-transparent"
                                />
                                <div className="ndc-glass absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5 bg-[#0E1116]/72 backdrop-blur-md border border-white/15 px-5 py-3.5 flex items-center justify-between gap-4">
                                    <div className="min-w-0">
                                        <p className="text-[13px] font-medium text-[#F7F8F6] truncate">
                                            Diagnostic-First Consultancy
                                        </p>
                                        <p className="text-[12px] text-[#A1AAB5] truncate">
                                            Serving UK &amp; International Growth Businesses
                                        </p>
                                    </div>
                                    {showreelUrl && (
                                        <button
                                            type="button"
                                            onClick={openShowreel}
                                            className="ndc-press inline-flex items-center gap-2 text-[12px] font-semibold text-[#F7F8F6] hover:text-[#D9AC5B] shrink-0 cursor-pointer"
                                        >
                                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#C6923A] text-[#0E1116]">
                                                <Play className="w-3.5 h-3.5 ml-0.5" />
                                            </span>
                                            <span className="hidden sm:inline">Watch Showcase</span>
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
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#12352C]">
                                The Integrated Mandate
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
                                Fragmented Vendor Setup
                            </p>
                            <ul className="space-y-3 text-[15px] text-[#47505B]">
                                <li className="flex gap-3">
                                    <span className="text-[#A1AAB5]">—</span>
                                    <span>Strategy decks disconnected from real creative and engineering execution</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-[#A1AAB5]">—</span>
                                    <span>Video editors and media buyers operating without shared conversion telemetry</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-[#A1AAB5]">—</span>
                                    <span>Websites launched without cohesive brand identity or qualified intake funnels</span>
                                </li>
                            </ul>
                        </div>

                        <div className="py-8 md:pl-10 space-y-4">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#12352C]">
                                Nasir Digital Consultancy Model
                            </p>
                            <ul className="space-y-3 text-[15px] text-[#0E1116]">
                                <li className="flex gap-3">
                                    <span className="text-[#C6923A] font-semibold">01</span>
                                    <span>Every mandate opens with a senior commercial and technical diagnosis</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-[#C6923A] font-semibold">02</span>
                                    <span>Video, design, engineering, and marketing execute from one shared brief</span>
                                </li>
                                <li className="flex gap-3">
                                    <span className="text-[#C6923A] font-semibold">03</span>
                                    <span>One accountable UK-registered partner reporting on qualified pipeline</span>
                                </li>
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
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#12352C]">
                                In-House Disciplines
                            </p>
                            <h2 className="font-display text-3xl sm:text-4xl md:text-[44px] leading-[1.08] tracking-[-0.02em] text-[#0E1116]">
                                Five specialist divisions operating as one command desk.
                            </h2>
                        </div>
                        <Link
                            href="/capabilities"
                            className="ndc-underline-link text-[14px] font-semibold text-[#12352C] shrink-0"
                        >
                            Compare all capabilities
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>

                    <EcosystemExplorer services={services} onWatchShowreel={openShowreel} />
                </div>
            </section>

            {/* 4. SELECTED WORK & EXECUTION ARCHITECTURE (ZERO IMAGE RECYCLING) */}
            <section className="ndc-cv-auto bg-[#0E1116] text-[#F7F8F6] py-16 md:py-22 border-b border-white/10">
                <div className="ndc-container space-y-10">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                        <div className="space-y-3 max-w-2xl">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#C6923A]">
                                Selected Work &amp; Blueprints
                            </p>
                            <h2 className="font-display text-3xl sm:text-4xl md:text-[44px] leading-[1.08] tracking-[-0.02em]">
                                Execution architectures uniting strategy, craft, and scale.
                            </h2>
                            <p className="text-[14px] text-[#A1AAB5]">
                                Representative capability blueprints illustrating NDC multi-team delivery standards.
                            </p>
                        </div>
                        <Link
                            href="/work"
                            className="ndc-underline-link text-[14px] font-semibold text-[#F7F8F6] shrink-0"
                        >
                            Full archive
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
                                            Read brief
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
                                                Brief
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
                                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#12352C]">
                                    Operating Cadence
                                </p>
                                <h2 className="font-display text-3xl sm:text-4xl md:text-[44px] leading-[1.08] tracking-[-0.02em] text-[#0E1116]">
                                    From initial diagnosis to compounding delivery.
                                </h2>
                            </div>
                            <Link
                                href="/process"
                                className="ndc-underline-link text-[14px] font-semibold text-[#12352C] shrink-0"
                            >
                                Detailed methodology
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#E3E6E2] bg-white">
                            {OPERATING_STAGES.map((stage) => (
                                <div
                                    key={stage.step}
                                    className="p-7 border-r border-b border-[#E3E6E2] space-y-4"
                                >
                                    <div className="flex items-baseline justify-between">
                                        <span className="font-display text-3xl text-[#12352C]">{stage.step}</span>
                                        <span className="text-[12px] font-medium text-[#47505B]">{stage.duration}</span>
                                    </div>
                                    <h3 className="font-display text-2xl text-[#0E1116] whitespace-nowrap">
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
                                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#12352C]">
                                    How Clients Engage NDC
                                </p>
                                <h3 className="font-display text-3xl text-[#0E1116]">
                                    Three structured commercial models.
                                </h3>
                            </div>
                            <p className="text-[14px] text-[#47505B] max-w-md">
                                Every scope is quoted transparently after diagnosis — no opaque retainer bloat.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {ENGAGEMENT_MODELS.map((model, idx) => {
                                const isPartner = idx === 2;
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
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#12352C]">
                                Verified Client Perspectives
                            </p>
                            <h2 className="font-display text-3xl sm:text-4xl leading-[1.1] tracking-[-0.02em] text-[#0E1116]">
                                Endorsed by the leadership teams we partner with.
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
                                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#12352C]">
                                    Executive Briefings
                                </p>
                                <h2 className="font-display text-3xl sm:text-4xl leading-[1.1] tracking-[-0.02em] text-[#0E1116]">
                                    Latest insights from the consultancy desk.
                                </h2>
                            </div>
                            <Link
                                href="/insights"
                                className="ndc-underline-link text-[14px] font-semibold text-[#12352C] shrink-0"
                            >
                                All briefings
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
            <section className="ndc-cv-auto bg-[#12352C] text-[#F7F8F6] py-16 md:py-20">
                <div className="ndc-container">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
                        <div className="space-y-4 max-w-2xl">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#C6923A]">
                                Begin With Clarity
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
                                className="ndc-press inline-flex items-center justify-center gap-2 bg-[#C6923A] text-[#0E1116] px-7 py-3.5 rounded-[2px] text-[14px] font-semibold hover:bg-[#D9AC5B]"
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
                                WhatsApp Desk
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
