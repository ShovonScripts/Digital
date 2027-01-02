import React, { lazy, Suspense, useMemo, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, Play, Search } from 'lucide-react';
import SiteLayout from '../Components/SiteLayout';
import OptimizedImage from '../Components/OptimizedImage';
import Breadcrumbs from '../Components/Breadcrumbs';
import { ModalSkeleton } from '../Components/Skeletons';
import { ModalErrorBoundary } from '../Components/AppErrorBoundary';

const VideoModal = lazy(() => import('../Components/VideoModal'));

const DEFAULT_CATEGORIES = [
    { key: 'all', label: 'All Disciplines' },
    { key: 'consultancy', label: 'Strategic Consultancy' },
    { key: 'video', label: 'Video Production' },
    { key: 'graphics', label: 'Brand & Design' },
    { key: 'development', label: 'Web & App Engineering' },
    { key: 'marketing', label: 'Digital Marketing' },
];

export default function Work({ caseStudies = [], workCategories = [], initialCategory = 'all' }) {
    const { props } = usePage();
    const site = props.site || {};
    const seoTitle = site.seo_work_title || 'Selected Work & Blueprints | Nasir Digital Consultancy (NDC)';
    const eyebrow = site.work_hero_eyebrow || 'Selected Work & Examples';
    const headline = site.work_hero_title || 'How we plan, design, build, and market for our clients.';
    const subcopy =
        site.work_hero_subtitle ||
        'Example projects showing how our in-house teams connect strategy, creative production, websites, and marketing to drive real inquiries.';

    const CATEGORIES = useMemo(() => {
        if (!Array.isArray(workCategories) || workCategories.length === 0) return DEFAULT_CATEGORIES;
        return [
            { key: 'all', label: 'All Disciplines' },
            ...workCategories.map((c) => ({
                key: c.slug,
                label: c.name,
            })),
        ];
    }, [workCategories]);

    const [category, setCategory] = useState(
        CATEGORIES.some((c) => c.key === initialCategory) ? initialCategory : 'all'
    );
    const [query, setQuery] = useState('');
    const [videoState, setVideoState] = useState({ open: false, title: '', url: '', poster: '' });

    const filtered = useMemo(() => {
        return caseStudies.filter((item) => {
            const matchesCat = category === 'all' || item.category === category;
            const q = query.trim().toLowerCase();
            const matchesQuery =
                !q ||
                item.title.toLowerCase().includes(q) ||
                item.summary.toLowerCase().includes(q) ||
                item.client_sector.toLowerCase().includes(q);
            return matchesCat && matchesQuery;
        });
    }, [caseStudies, category, query]);

    return (
        <SiteLayout headerTone="light">
            <Head title={seoTitle} />

            <section className="bg-obsidian text-[#F7F8F6] py-16 md:py-24 border-b border-white/10">
                <div className="ndc-container space-y-6">
                    <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Work' }]} tone="dark" />
                    <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-brass">
                        {eyebrow}
                    </p>
                    <h1 className="font-display text-4xl sm:text-5xl md:text-[56px] leading-[1.06] tracking-[-0.02em] max-w-3xl">
                        {headline}
                    </h1>
                    <p className="text-[17px] leading-relaxed text-[#A1AAB5] max-w-2xl">
                        {subcopy}
                    </p>
                </div>
            </section>

            <section className="bg-[#F7F8F6] py-14 md:py-20">
                <div className="ndc-container space-y-10">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-6 border-b border-[#E3E6E2]">
                        <div className="flex flex-wrap gap-2">
                            {CATEGORIES.map((cat) => (
                                <button
                                    key={cat.key}
                                    type="button"
                                    onClick={() => setCategory(cat.key)}
                                    className={`ndc-press px-4 py-2 text-[13px] font-medium rounded-[2px] border cursor-pointer ${
                                        category === cat.key
                                            ? 'bg-[#12352C] text-[#F7F8F6] border-[#12352C]'
                                            : 'bg-white text-[#47505B] border-[#E3E6E2] hover:border-[#12352C] hover:text-[#0E1116]'
                                    }`}
                                >
                                    {cat.label}
                                </button>
                            ))}
                        </div>

                        <div className="relative w-full lg:w-72">
                            <Search className="w-4 h-4 text-[#47505B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search projects..."
                                aria-label="Search projects"
                                className="w-full h-10 pl-10 pr-3.5 bg-white border border-[#E3E6E2] rounded-[3px] text-[14px] text-[#0E1116]"
                            />
                        </div>
                    </div>

                    {filtered.length === 0 ? (
                        <div className="bg-white border border-[#E3E6E2] p-12 text-center space-y-3">
                            <p className="font-display text-2xl text-[#0E1116]">No matching blueprints found</p>
                            <p className="text-[14px] text-[#47505B]">
                                Clear the search term or select another discipline filter.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                            {filtered.map((item) => (
                                <article
                                    key={item.slug}
                                    className="group ndc-card-lift bg-white border border-[#E3E6E2] hover:border-[#12352C] flex flex-col overflow-hidden"
                                >
                                    <div className="relative aspect-[16/10] overflow-hidden bg-[#0E1116]">
                                        <OptimizedImage
                                            src={item.thumbnail_path || '/images/ndc/work-brand-system.webp'}
                                            alt={item.title}
                                            width="1248"
                                            height="832"
                                            sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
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
                                                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-[#0E1116]/90 text-[#F7F8F6] px-3 py-1.5 rounded-[3px] text-[12px] font-semibold hover:bg-[#C6923A] hover:text-[#0E1116] transition-colors cursor-pointer"
                                            >
                                                <Play className="w-3.5 h-3.5" />
                                                Preview
                                            </button>
                                        )}
                                    </div>

                                    <div className="p-6 flex flex-col justify-between flex-1 space-y-5">
                                        <div className="space-y-2.5">
                                            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#12352C]">
                                                {item.client_sector}
                                            </p>
                                            <h2 className="font-display text-2xl leading-snug text-[#0E1116]">
                                                <Link href={`/work/${item.slug}`} prefetch className="hover:text-[#12352C] transition-colors">
                                                    {item.title}
                                                </Link>
                                            </h2>
                                            <p className="text-[14px] text-[#47505B] leading-relaxed">
                                                {item.summary}
                                            </p>
                                        </div>

                                        <div className="pt-4 border-t border-[#E3E6E2] flex items-center justify-between gap-4">
                                            <span className="text-[12px] text-[#47505B] truncate">
                                                {(item.disciplines || []).slice(0, 2).join(' · ')}
                                            </span>
                                            <Link
                                                href={`/work/${item.slug}`}
                                                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#12352C] hover:text-[#0D2821] shrink-0"
                                            >
                                                View project
                                                <ArrowUpRight className="w-4 h-4" />
                                            </Link>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {videoState.open && (
                <ModalErrorBoundary tone="dark" onClose={() => setVideoState((prev) => ({ ...prev, open: false }))}>
                    <Suspense fallback={<ModalSkeleton variant="video" label="Loading video preview..." />}>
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
