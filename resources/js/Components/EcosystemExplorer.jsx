import React, { startTransition, useState } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, Check, Play } from 'lucide-react';
import OptimizedImage from './OptimizedImage';

const FALLBACK_SHORT_TAB_LABELS = {
    'strategic-consultancy': 'Consultancy',
    'video-production': 'Video Suite',
    'graphic-design-brand': 'Brand Design',
    'web-app-engineering': 'Web & Apps',
    'digital-marketing': 'Marketing',
};

export default function EcosystemExplorer({ services = [], onWatchShowreel }) {
    const [activeIndex, setActiveIndex] = useState(0);

    if (!services.length) return null;

    const current = services[activeIndex] || services[0];
    const isVideoTab = current.slug === 'video-production';

    return (
        <div className="space-y-10">
            {/* Architectural Horizontal Tab Ledger (Zero box-in-box nesting) */}
            <div
                role="tablist"
                aria-label="NDC Integrated Disciplines"
                className={`grid grid-cols-2 sm:grid-cols-3 ${
                    services.length >= 5
                        ? 'lg:grid-cols-5'
                        : services.length === 4
                          ? 'lg:grid-cols-4'
                          : 'lg:grid-cols-3'
                } border-y border-[#E3E6E2]`}
            >
                {services.map((service, idx) => {
                    const selected = idx === activeIndex;
                    const shortLabel =
                        (service.short_label && service.short_label.trim()) ||
                        FALLBACK_SHORT_TAB_LABELS[service.slug] ||
                        service.title;
                    return (
                        <button
                            key={service.slug}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            onClick={() => startTransition(() => setActiveIndex(idx))}
                            className={`ndc-press relative text-left px-4 py-5 sm:px-5 transition-colors cursor-pointer border-b sm:border-b-0 sm:border-r last:border-r-0 border-[#E3E6E2] ${
                                selected
                                    ? 'bg-[#0E1116] text-[#F7F8F6]'
                                    : 'bg-white text-[#47505B] hover:bg-[#F7F8F6] hover:text-[#0E1116]'
                            }`}
                        >
                            <span
                                className={`block text-[11px] font-semibold tracking-[0.12em] ${
                                    selected ? 'text-[#C6923A]' : 'text-[#8C95A0]'
                                }`}
                            >
                                {service.pillar_number}
                            </span>
                            <span className="mt-1 block font-display text-[19px] leading-snug">
                                {shortLabel}
                            </span>
                            {selected && (
                                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#C6923A]" />
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Unified Visual + Editorial Specification Stage */}
            <div
                key={current.slug}
                role="tabpanel"
                className="ndc-panel-enter grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start"
            >
                {/* Left: Bespoke Discipline Photography */}
                <div className="lg:col-span-6 space-y-4">
                    <div className="relative group aspect-[3/2] overflow-hidden bg-[#0E1116] border border-[#E3E6E2]">
                        <OptimizedImage
                            src={current.image_path || '/images/ndc/work-digital-platform.webp'}
                            alt={current.title}
                            width="1248"
                            height="832"
                            sizes="(min-width: 1024px) 50vw, 100vw"
                            placeholder
                            className="w-full h-full object-cover ndc-img-zoom"
                        />
                        {isVideoTab && onWatchShowreel && (
                            <button
                                type="button"
                                onClick={onWatchShowreel}
                                className="ndc-press ndc-glass absolute bottom-5 left-5 inline-flex items-center gap-2.5 bg-[#0E1116]/80 backdrop-blur-md text-[#F7F8F6] border border-white/20 px-4 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#C6923A] hover:text-[#0E1116] hover:border-[#C6923A] cursor-pointer"
                            >
                                <Play className="w-3.5 h-3.5" />
                                Preview Video Showcase
                            </button>
                        )}
                    </div>

                    {/* Quiet editorial outcomes strip — flat hairline, zero nested boxes */}
                    {current.outcomes && current.outcomes.length > 0 && (
                        <div className="pt-4 border-t border-[#E3E6E2] grid grid-cols-1 sm:grid-cols-3 gap-5">
                            {current.outcomes.map((outcome) => (
                                <p key={outcome} className="text-[13px] leading-snug text-[#47505B] border-l-2 border-[#C6923A] pl-3">
                                    {outcome}
                                </p>
                            ))}
                        </div>
                    )}
                </div>

                {/* Right: Disciplined Specification Copy & Deliverables */}
                <div className="lg:col-span-6 flex flex-col justify-between space-y-7">
                    <div className="space-y-4">
                        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#12352C]">
                            Pillar {current.pillar_number} · In-House Division
                        </p>
                        <h3 className="font-display text-3xl sm:text-[38px] leading-[1.08] tracking-[-0.02em] text-[#0E1116]">
                            {current.title}
                        </h3>
                        <p className="font-display italic text-[20px] leading-snug text-[#12352C]">
                            {current.tagline}
                        </p>
                        <p className="text-[15.5px] leading-[1.68] text-[#47505B]">
                            {current.description}
                        </p>
                    </div>

                    <div className="pt-5 border-t border-[#E3E6E2]">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#47505B] mb-4">
                            Core Deliverables
                        </p>
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                            {(current.deliverables || []).map((item) => (
                                <li key={item} className="flex items-start gap-2.5 text-[14px] text-[#0E1116] leading-snug">
                                    <Check className="w-4 h-4 text-[#12352C] mt-0.5 shrink-0" strokeWidth={2.25} />
                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="pt-5 border-t border-[#E3E6E2] flex flex-wrap items-center gap-6">
                        <Link
                            href={`/audit?discipline=${encodeURIComponent(current.title)}`}
                            className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-6 py-3 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821]"
                        >
                            Audit This Discipline
                            <ArrowUpRight className="w-4 h-4" />
                        </Link>
                        <Link
                            href={`/capabilities#${current.slug}`}
                            className="ndc-underline-link text-[14px] font-semibold text-[#0E1116] hover:text-[#12352C]"
                        >
                            Full specification
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
