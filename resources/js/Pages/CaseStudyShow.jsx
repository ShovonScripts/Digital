import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ArrowUpRight, Play } from 'lucide-react';
import SiteLayout from '../Components/SiteLayout';
import VideoModal from '../Components/VideoModal';

export default function CaseStudyShow({ caseStudy, related = [] }) {
    const [videoOpen, setVideoOpen] = useState(false);

    return (
        <SiteLayout headerTone="light">
            <Head title={`${caseStudy.title} | NDC Case Blueprint`} />

            <section className="bg-[#0E1116] text-[#F7F8F6] py-14 md:py-20 border-b border-white/10">
                <div className="ndc-container space-y-8">
                    <Link
                        href="/work"
                        className="inline-flex items-center gap-2 text-[13px] font-medium text-[#A1AAB5] hover:text-white transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Work Archive
                    </Link>

                    <div className="max-w-4xl space-y-4">
                        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#C6923A]">
                            {caseStudy.client_sector}
                        </p>
                        <h1 className="font-display text-4xl sm:text-5xl leading-[1.08] tracking-[-0.02em]">
                            {caseStudy.title}
                        </h1>
                        <p className="text-[18px] leading-relaxed text-[#A1AAB5] max-w-3xl">
                            {caseStudy.summary}
                        </p>
                    </div>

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
                </div>
            </section>

            <section className="bg-[#F7F8F6] py-14 md:py-20">
                <div className="ndc-container space-y-14">
                    {/* Hero Image & Video Trigger */}
                    <div className="relative aspect-[16/9] max-h-[560px] w-full overflow-hidden border border-[#E3E6E2] bg-[#0E1116]">
                        <img
                            src={caseStudy.thumbnail_path || '/images/ndc/hero-boardroom.jpg'}
                            alt={caseStudy.title}
                            className="w-full h-full object-cover"
                        />
                        {caseStudy.video_url && (
                            <button
                                type="button"
                                onClick={() => setVideoOpen(true)}
                                className="absolute inset-0 m-auto w-fit h-fit inline-flex items-center gap-3 bg-[#0E1116]/90 text-[#F7F8F6] border border-white/25 px-7 py-4 rounded-[3px] text-[14px] font-semibold hover:bg-[#C6923A] hover:text-[#0E1116] hover:border-[#C6923A] transition-colors cursor-pointer"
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
                                    <p className="font-display text-3xl text-[#12352C]">{metric.value}</p>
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

                    {/* CTA */}
                    <div className="bg-[#0E1116] text-[#F7F8F6] p-8 md:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="space-y-2 max-w-xl">
                            <h2 className="font-display text-3xl">Facing a similar challenge?</h2>
                            <p className="text-[15px] text-[#A1AAB5]">
                                Let our consultants audit your current stack, brand, content, and acquisition funnel before prescribing a roadmap.
                            </p>
                        </div>
                        <Link
                            href="/audit"
                            className="inline-flex items-center justify-center gap-2 bg-[#C6923A] text-[#0E1116] px-7 py-3.5 rounded-[3px] text-[14px] font-semibold hover:bg-[#D9AC5B] transition-colors shrink-0"
                        >
                            Book Strategy Audit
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

            <VideoModal
                isOpen={videoOpen}
                onClose={() => setVideoOpen(false)}
                title={caseStudy.title}
                videoUrl={caseStudy.video_url}
                poster={caseStudy.thumbnail_path}
            />
        </SiteLayout>
    );
}
