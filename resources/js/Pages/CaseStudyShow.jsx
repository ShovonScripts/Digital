import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, ChevronLeft, ChevronRight, ExternalLink, Play, X } from 'lucide-react';
import SiteLayout from '../Components/SiteLayout';
import OptimizedImage from '../Components/OptimizedImage';
import Breadcrumbs from '../Components/Breadcrumbs';
import ReadingProgressBar from '../Components/ReadingProgressBar';
import ShareBar from '../Components/ShareBar';
import AnimatedMetric from '../Components/AnimatedMetric';
import { ModalSkeleton } from '../Components/Skeletons';
import { ModalErrorBoundary } from '../Components/AppErrorBoundary';
import { useFocusTrap } from '../hooks/useFocusTrap';

const VideoModal = lazy(() => import('../Components/VideoModal'));

export default function CaseStudyShow({ caseStudy, related = [], isPreview = false, previewExpiresAt = null }) {
    const { props } = usePage();
    const site = props.site || {};
    const [videoOpen, setVideoOpen] = useState(false);
    const [lightboxIdx, setLightboxIdx] = useState(null);

    const gallery = caseStudy.images || [];
    const technologies = caseStudy.technologies || [];

    const lightboxRef = useFocusTrap(lightboxIdx !== null, {
        onEscape: () => setLightboxIdx(null),
    });

    useEffect(() => {
        if (lightboxIdx === null) return;
        const onKey = (e) => {
            if (e.key === 'ArrowRight') setLightboxIdx((i) => (i + 1) % gallery.length);
            else if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i - 1 + gallery.length) % gallery.length);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [lightboxIdx, gallery.length]);

    const breadcrumbItems = [
        { label: 'Home', href: '/' },
        { label: 'Work', href: '/work' },
        { label: caseStudy.title },
    ];

    return (
        <SiteLayout headerTone="light">
            <Head title={isPreview ? `[PREVIEW] ${caseStudy.title}` : (caseStudy.seo_title || `${caseStudy.title} | NDC Case Blueprint`)} />
            <ReadingProgressBar />

            {isPreview && (
                <div className="no-print bg-[#FFF5E6] border-b border-[#E8D0A0] text-[#734A08] px-6 py-3 text-center text-[13px] font-medium">
                    Draft Preview — Not publicly indexed. {previewExpiresAt ? `Link expires ${previewExpiresAt}.` : ''}
                </div>
            )}

            <section className="bg-[#0E1116] text-[#F7F8F6] py-14 md:py-20 border-b border-white/10">
                <div className="ndc-container space-y-8">
                    <Breadcrumbs items={breadcrumbItems} tone="dark" />

                    <div className="max-w-4xl space-y-4">
                        <div className="flex flex-wrap items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#C6923A]">
                            <span>{caseStudy.client_sector}</span>
                            {caseStudy.client_name && (
                                <>
                                    <span className="text-white/25">·</span>
                                    <span className="text-[#F7F8F6] normal-case tracking-normal font-medium">
                                        Client: {caseStudy.client_name}
                                    </span>
                                </>
                            )}
                            {caseStudy.client_website && (
                                <a
                                    href={caseStudy.client_website}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-[#A1AAB5] hover:text-white normal-case tracking-normal font-normal"
                                >
                                    Visit Site
                                    <ExternalLink className="w-3 h-3" />
                                </a>
                            )}
                        </div>

                        <h1 className="font-display text-4xl sm:text-5xl leading-[1.08] tracking-[-0.02em]">
                            {caseStudy.title}
                        </h1>
                        <p className="text-[18px] leading-relaxed text-[#A1AAB5] max-w-3xl">
                            {caseStudy.summary}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                            <div className="flex flex-wrap gap-2">
                                {(caseStudy.disciplines || []).map((discipline) => (
                                    <span
                                        key={discipline}
                                        className="px-3.5 py-1.5 text-[12px] font-medium bg-white/5 border border-white/15 text-[#F7F8F6] rounded-[2px]"
                                    >
                                        {discipline}
                                    </span>
                                ))}
                            </div>
                            {technologies.length > 0 && (
                                <p className="text-[12px] text-[#A1AAB5]">
                                    <span className="text-[#C6923A] font-semibold mr-2 uppercase tracking-[0.08em]">Stack:</span>
                                    {technologies.join(' · ')}
                                </p>
                            )}
                        </div>
                        {!isPreview && <ShareBar title={caseStudy.title} tone="dark" showPrint />}
                    </div>
                </div>
            </section>

            <section className="bg-[#F7F8F6] py-14 md:py-20">
                <div className="ndc-container space-y-14">
                    {/* Hero Image & Video Trigger */}
                    <div className="relative aspect-[16/9] max-h-[560px] w-full overflow-hidden border border-[#E3E6E2] bg-[#0E1116]">
                        <OptimizedImage
                            src={caseStudy.thumbnail_path || '/images/ndc/work-brand-system.webp'}
                            alt={caseStudy.title}
                            width="1248"
                            height="832"
                            sizes="(min-width: 1280px) 1200px, 100vw"
                            responsiveWidths={caseStudy.thumbnail_variants}
                            priority
                            className="w-full h-full object-cover"
                        />
                        {caseStudy.video_url && (
                            <button
                                type="button"
                                onClick={() => setVideoOpen(true)}
                                className="ndc-press absolute inset-0 m-auto w-fit h-fit inline-flex items-center gap-3 bg-[#0E1116]/90 text-[#F7F8F6] border border-white/25 px-7 py-4 rounded-[2px] text-[14px] font-semibold hover:bg-[#C6923A] hover:text-[#0E1116] hover:border-[#C6923A] cursor-pointer"
                            >
                                <Play className="w-4 h-4" />
                                Watch Production Showcase
                            </button>
                        )}
                    </div>

                    {/* Snapshot Metrics */}
                    {caseStudy.metrics && caseStudy.metrics.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#E3E6E2] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#E3E6E2]">
                            {caseStudy.metrics.map((metric) => (
                                <div key={metric.label} className="p-7 space-y-1">
                                    <p className="font-display text-3xl text-[#12352C]">
                                        <AnimatedMetric value={metric.value} />
                                    </p>
                                    <p className="text-[13px] font-medium text-[#47505B]">{metric.label}</p>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Narrative Breakdown */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="bg-white border border-[#E3E6E2] p-8 space-y-4">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#C6923A]">
                                01 · Business Challenge
                            </p>
                            <h2 className="font-display text-2xl text-[#0E1116]">What held growth back</h2>
                            <p className="text-[15px] leading-relaxed text-[#47505B]">
                                {caseStudy.challenge}
                            </p>
                        </div>

                        <div className="bg-[#12352C] text-[#F7F8F6] border border-[#12352C] p-8 space-y-4">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#C6923A]">
                                02 · Consultant Diagnosis
                            </p>
                            <h2 className="font-display text-2xl text-[#F7F8F6]">Root-cause findings</h2>
                            <p className="text-[15px] leading-relaxed text-[#D6DDD9]">
                                {caseStudy.diagnosis}
                            </p>
                        </div>

                        <div className="bg-white border border-[#E3E6E2] p-8 space-y-4">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#C6923A]">
                                03 · Integrated Execution
                            </p>
                            <h2 className="font-display text-2xl text-[#0E1116]">How our teams delivered</h2>
                            <p className="text-[15px] leading-relaxed text-[#47505B]">
                                {caseStudy.execution}
                            </p>
                        </div>
                    </div>

                    {/* Measurable Results Narrative (when provided) */}
                    {caseStudy.results && (
                        <div className="bg-white border-l-4 border-[#12352C] border-y border-r border-[#E3E6E2] p-8 md:p-10 space-y-3">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#12352C]">
                                04 · Outcomes &amp; Commercial Results
                            </p>
                            <p className="text-[16px] leading-relaxed text-[#0E1116] max-w-4xl whitespace-pre-line">
                                {caseStudy.results}
                            </p>
                        </div>
                    )}

                    {/* Project Image Gallery */}
                    {gallery.length > 0 && (
                        <div className="space-y-6">
                            <div className="flex items-end justify-between border-b border-[#E3E6E2] pb-4">
                                <div>
                                    <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#12352C]">
                                        Project Gallery
                                    </p>
                                    <h2 className="font-display text-3xl text-[#0E1116] mt-1">
                                        Deliverables &amp; Visual Artifacts
                                    </h2>
                                </div>
                                <span className="text-[13px] text-[#47505B]">{gallery.length} frames</span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {gallery.map((img, idx) => (
                                    <button
                                        key={img.id}
                                        type="button"
                                        onClick={() => setLightboxIdx(idx)}
                                        aria-label={`Inspect ${img.alt_text || caseStudy.title} full size`}
                                        className="group text-left bg-white border border-[#E3E6E2] hover:border-[#12352C] overflow-hidden cursor-pointer"
                                    >
                                        <div className="aspect-[3/2] overflow-hidden bg-[#0E1116]">
                                            <OptimizedImage
                                                src={img.image_path}
                                                alt={img.alt_text || `${caseStudy.title} deliverable preview`}
                                                width="1200"
                                                height="800"
                                                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                                                responsiveWidths={img.variants}
                                                placeholder
                                                className="w-full h-full object-cover ndc-img-zoom"
                                            />
                                        </div>
                                        {img.caption && (
                                            <p className="px-4 py-2.5 text-[12.5px] text-[#47505B] border-t border-[#E3E6E2] line-clamp-2">
                                                {img.caption}
                                            </p>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* CTA */}
                    <div className="bg-obsidian text-[#F7F8F6] p-8 md:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="space-y-2 max-w-xl">
                            <h2 className="font-display text-3xl">{site.work_cta_title || 'Facing a similar challenge?'}</h2>
                            <p className="text-[15px] text-[#A1AAB5]">
                                {site.work_cta_subtitle || 'Let our consultants audit your current stack, brand, content, and acquisition funnel before prescribing a roadmap.'}
                            </p>
                        </div>
                        <Link
                            href="/audit"
                            className="ndc-press inline-flex items-center justify-center gap-2 bg-brass text-obsidian px-7 py-3.5 rounded-[2px] text-[14px] font-semibold hover:bg-brass-soft shrink-0"
                        >
                            {site.hero_cta_label || 'Book Strategy Audit'}
                            <ArrowUpRight className="w-4 h-4" />
                        </Link>
                    </div>

                    {/* Related */}
                    {related.length > 0 && (
                        <div className="pt-8 border-t border-[#E3E6E2] space-y-6">
                            <h3 className="font-display text-2xl text-[#0E1116]">More NDC Blueprints</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {related.map((item) => (
                                    <Link
                                        key={item.slug}
                                        href={`/work/${item.slug}`}
                                        className="group ndc-card-lift bg-white border border-[#E3E6E2] hover:border-[#12352C] p-6 space-y-3"
                                    >
                                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#12352C]">
                                            {item.category}
                                        </p>
                                        <h4 className="font-display text-xl text-[#0E1116] group-hover:text-[#12352C] transition-colors">
                                            {item.title}
                                        </h4>
                                        <p className="text-[13px] text-[#47505B] line-clamp-2">{item.summary}</p>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* Gallery Lightbox Modal */}
            {lightboxIdx !== null && gallery[lightboxIdx] && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Project Gallery Lightbox"
                    className="fixed inset-0 z-[95] bg-[#0E1116]/94 backdrop-blur-md flex items-center justify-center p-4 md:p-8"
                    onClick={() => setLightboxIdx(null)}
                >
                    <div
                        ref={lightboxRef}
                        className="ndc-modal-enter relative max-w-5xl w-full space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between text-[#F7F8F6]">
                            <span className="text-[13px] text-[#A1AAB5]">
                                {lightboxIdx + 1} / {gallery.length}
                            </span>
                            <button
                                type="button"
                                onClick={() => setLightboxIdx(null)}
                                aria-label="Close lightbox"
                                className="ndc-press inline-flex items-center justify-center w-9 h-9 rounded-[2px] text-[#A1AAB5] hover:text-white hover:bg-white/10 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="relative bg-black border border-white/15">
                            <OptimizedImage
                                src={gallery[lightboxIdx].image_path}
                                alt={gallery[lightboxIdx].alt_text || caseStudy.title}
                                width="1280"
                                height="853"
                                sizes="(min-width: 1024px) 1024px, 100vw"
                                responsiveWidths={gallery[lightboxIdx].variants}
                                priority
                                pictureClassName="block w-full"
                                className="w-full max-h-[75vh] object-contain mx-auto"
                            />
                            {gallery.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        aria-label="Previous image"
                                        onClick={() => setLightboxIdx((i) => (i - 1 + gallery.length) % gallery.length)}
                                        className="ndc-press absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#0E1116]/80 border border-white/20 text-white inline-flex items-center justify-center rounded-[2px] cursor-pointer"
                                    >
                                        <ChevronLeft className="w-5 h-5" />
                                    </button>
                                    <button
                                        type="button"
                                        aria-label="Next image"
                                        onClick={() => setLightboxIdx((i) => (i + 1) % gallery.length)}
                                        className="ndc-press absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#0E1116]/80 border border-white/20 text-white inline-flex items-center justify-center rounded-[2px] cursor-pointer"
                                    >
                                        <ChevronRight className="w-5 h-5" />
                                    </button>
                                </>
                            )}
                        </div>
                        {gallery[lightboxIdx].caption && (
                            <p className="text-center text-[13.5px] text-[#D1D7DF] px-4">
                                {gallery[lightboxIdx].caption}
                            </p>
                        )}
                    </div>
                </div>
            )}

            {videoOpen && (
                <ModalErrorBoundary tone="dark" onClose={() => setVideoOpen(false)}>
                    <Suspense fallback={<ModalSkeleton variant="video" label="Loading video player..." />}>
                        <VideoModal
                            isOpen={videoOpen}
                            onClose={() => setVideoOpen(false)}
                            title={caseStudy.title}
                            videoUrl={caseStudy.video_url}
                            poster={caseStudy.thumbnail_path}
                        />
                    </Suspense>
                </ModalErrorBoundary>
            )}
        </SiteLayout>
    );
}
