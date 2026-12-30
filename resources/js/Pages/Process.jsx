import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import SiteLayout from '../Components/SiteLayout';

const STAGES = [
    {
        num: '01',
        title: 'Discovery & Commercial Audit',
        window: 'Week 1',
        summary: 'We listen to leadership before recommending a single deliverable. Every assumption is tested against revenue reality, customer friction, and existing analytics.',
        outputs: [
            'Stakeholder & leadership diagnostic interview',
            'Website, brand, video & ad-account audit',
            'Competitor positioning & offer gap review',
            'Technical architecture & hosting cost assessment',
        ],
    },
    {
        num: '02',
        title: 'Written 90-Day Strategy Blueprint',
        window: 'Week 2',
        summary: 'You receive a clear, prioritized action plan linking strategy directly to deliverables across video, graphic design, engineering, and digital marketing.',
        outputs: [
            'Sequenced roadmap with clear dependencies',
            'Fixed milestone quotes or monthly partnership scope',
            'Defined KPIs, target conversion events & SLA commitments',
            'Single accountable lead consultant assignment',
        ],
    },
    {
        num: '03',
        title: 'Coordinated Multi-Team Execution',
        window: 'Weeks 3–10',
        summary: 'All five in-house teams execute from the same shared brief — so brand guides match web templates, ad copy matches landing pages, and video cuts reinforce the sales narrative.',
        outputs: [
            'Weekly milestone check-ins & live preview links',
            'Unified brand, web, video & marketing QA checklist',
            'Structured feedback rounds with zero email chaos',
            'Full staging review before every public launch',
        ],
    },
    {
        num: '04',
        title: 'Measurement, Handover & Scale',
        window: 'Ongoing',
        summary: 'Post-launch is where compounding begins. We deliver full IP ownership, train your team on admin controls, and iterate using real pipeline attribution.',
        outputs: [
            'Full source-code, design & master-video handover',
            'Admin panel walkthrough & technical documentation',
            'Weekly marketing attribution & creative-testing loop',
            'Quarterly strategic recalibration sessions',
        ],
    },
];

export default function Process() {
    return (
        <SiteLayout headerTone="light">
            <Head title="Operating Process | Nasir Digital Consultancy (NDC)" />

            <section className="bg-[#0E1116] text-[#F7F8F6] py-16 md:py-24 border-b border-white/10">
                <div className="ndc-container space-y-6">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#C6923A]">
                        Diagnostic-First Methodology
                    </p>
                    <h1 className="font-display text-4xl sm:text-5xl md:text-[56px] leading-[1.06] tracking-[-0.02em] max-w-4xl">
                        A disciplined process that removes guesswork before build begins.
                    </h1>
                    <p className="text-[17px] leading-relaxed text-[#A1AAB5] max-w-2xl">
                        Every NDC engagement follows four transparent stages — giving leadership full clarity on priorities, cost, timelines, and commercial outcomes.
                    </p>
                </div>
            </section>

            <section className="bg-[#F7F8F6] py-16 md:py-24">
                <div className="ndc-container space-y-8">
                    {STAGES.map((stage) => (
                        <div
                            key={stage.num}
                            className="bg-white border border-[#E3E6E2] p-8 md:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
                        >
                            <div className="lg:col-span-5 space-y-3">
                                <div className="flex items-center gap-4">
                                    <span className="font-display text-4xl text-[#12352C]">{stage.num}</span>
                                    <span className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#C6923A] px-2.5 py-1 bg-[#F7F8F6] border border-[#E3E6E2]">
                                        {stage.window}
                                    </span>
                                </div>
                                <h2 className="font-display text-3xl text-[#0E1116]">{stage.title}</h2>
                                <p className="text-[15px] leading-relaxed text-[#47505B]">{stage.summary}</p>
                            </div>

                            <div className="lg:col-span-7 bg-[#F7F8F6] border border-[#E3E6E2] p-6 md:p-8 space-y-4">
                                <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#12352C]">
                                    Stage Deliverables
                                </p>
                                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    {stage.outputs.map((output) => (
                                        <li key={output} className="flex items-start gap-2.5 text-[14px] text-[#0E1116]">
                                            <CheckCircle2 className="w-4 h-4 text-[#12352C] mt-0.5 shrink-0" />
                                            <span>{output}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="bg-[#12352C] text-[#F7F8F6] py-16 md:py-20">
                <div className="ndc-container flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2 max-w-xl">
                        <h2 className="font-display text-3xl md:text-4xl">Start with Stage 01 today</h2>
                        <p className="text-[16px] text-[#D6DDD9]">
                            Share your current situation and receive a tailored diagnostic response within one business day.
                        </p>
                    </div>
                    <Link
                        href="/audit"
                        className="inline-flex items-center justify-center gap-2 bg-[#C6923A] text-[#0E1116] px-7 py-4 rounded-[3px] text-[14px] font-semibold hover:bg-[#D9AC5B] transition-colors shrink-0"
                    >
                        Book Strategy Audit
                        <ArrowUpRight className="w-4 h-4" />
                    </Link>
                </div>
            </section>
        </SiteLayout>
    );
}
