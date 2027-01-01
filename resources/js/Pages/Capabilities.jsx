import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import SiteLayout from '../Components/SiteLayout';
import OptimizedImage from '../Components/OptimizedImage';
import Breadcrumbs from '../Components/Breadcrumbs';

export default function Capabilities({ services = [] }) {
    const { props } = usePage();
    const site = props.site || {};
    const seoTitle = site.seo_capabilities_title || 'Capabilities | Nasir Digital Consultancy (NDC)';
    const eyebrow = site.capabilities_hero_eyebrow || 'Five Integrated Capabilities';
    const headline =
        site.capabilities_hero_title || 'Every strategic, creative, technical, and marketing capability under one roof.';
    const subcopy =
        site.capabilities_hero_subtitle ||
        'Engage one specialist team for a targeted mandate or combine all five disciplines into a single managed growth program governed by senior consultants.';

    return (
        <SiteLayout headerTone="light">
            <Head title={seoTitle} />

            <section className="bg-obsidian text-[#F7F8F6] py-16 md:py-24 border-b border-white/10">
                <div className="ndc-container space-y-6">
                    <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Capabilities' }]} tone="dark" />
                    <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-brass">
                        {eyebrow}
                    </p>
                    <h1 className="font-display text-4xl sm:text-5xl md:text-[56px] leading-[1.06] tracking-[-0.02em] max-w-4xl">
                        {headline}
                    </h1>
                    <p className="text-[17px] leading-relaxed text-[#A1AAB5] max-w-2xl">
                        {subcopy}
                    </p>

                    <div className="pt-6 flex flex-wrap gap-3">
                        {services.map((service) => (
                            <a
                                key={service.slug}
                                href={`#${service.slug}`}
                                className="inline-flex items-center gap-2 px-4 py-2 border border-white/15 bg-white/5 text-[13px] font-medium text-[#F7F8F6] rounded-[3px] hover:border-[#C6923A] hover:text-[#D9AC5B] transition-colors"
                            >
                                <span className="text-[#C6923A]">{service.pillar_number}</span>
                                <span>{service.title}</span>
                            </a>
                        ))}
                    </div>
                </div>
            </section>

            <div className="divide-y divide-[#E3E6E2]">
                {services.map((service, idx) => (
                    <section
                        key={service.slug}
                        id={service.slug}
                        className={`scroll-mt-24 py-20 md:py-24 ${idx % 2 === 0 ? 'bg-[#F7F8F6]' : 'bg-white'}`}
                    >
                        <div className="ndc-container">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                                <div className="lg:col-span-5 space-y-6">
                                    <div className="space-y-3">
                                        <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#12352C]">
                                            Pillar {service.pillar_number}
                                        </span>
                                        <h2 className="font-display text-3xl sm:text-4xl leading-[1.12] text-[#0E1116]">
                                            {service.title}
                                        </h2>
                                        <p className="font-display italic text-xl text-[#12352C]">
                                            {service.tagline}
                                        </p>
                                    </div>

                                    {service.image_path && (
                                        <div className="aspect-[3/2] overflow-hidden border border-[#E3E6E2] bg-[#ECEEEB]">
                                            <OptimizedImage
                                                src={service.image_path}
                                                alt={service.title}
                                                width="1248"
                                                height="832"
                                                sizes="(min-width: 1024px) 42vw, 100vw"
                                                priority={idx === 0}
                                                placeholder={idx !== 0}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="lg:col-span-7 space-y-8 lg:pt-8">
                                    <p className="text-[17px] leading-relaxed text-[#47505B]">
                                        {service.description}
                                    </p>

                                    <div className="bg-white border border-[#E3E6E2] p-7 space-y-5">
                                        <h3 className="font-sans text-[12px] font-semibold uppercase tracking-[0.1em] text-[#12352C]">
                                            Included Deliverables &amp; Scope
                                        </h3>
                                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            {(service.deliverables || []).map((item) => (
                                                <li key={item} className="flex items-start gap-2.5 text-[14px] text-[#0E1116] leading-snug">
                                                    <span className="mt-0.5 w-4 h-4 rounded-full bg-[#12352C] text-[#F7F8F6] inline-flex items-center justify-center shrink-0">
                                                        <Check className="w-2.5 h-2.5" strokeWidth={3} />
                                                    </span>
                                                    <span>{item}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        {(service.outcomes || []).map((outcome) => (
                                            <div key={outcome} className="border-l-2 border-[#C6923A] pl-4 py-1">
                                                <p className="text-[13px] font-medium text-[#0E1116] leading-snug">
                                                    {outcome}
                                                </p>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="pt-2 flex flex-wrap items-center gap-4">
                                        <Link
                                            href={`/audit?discipline=${encodeURIComponent(service.title)}`}
                                            className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-6 py-3 rounded-[2px] text-[14px] font-semibold hover:bg-[#0D2821]"
                                        >
                                            Request {service.title.split(' ')[0]} Audit
                                            <ArrowUpRight className="w-4 h-4" />
                                        </Link>
                                        <Link
                                            href="/work"
                                            className="ndc-underline-link text-[14px] font-medium text-[#0E1116]"
                                        >
                                            See related blueprints
                                            <ArrowRight className="w-4 h-4" />
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                ))}
            </div>
        </SiteLayout>
    );
}
