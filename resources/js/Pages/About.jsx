import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, ChevronDown, ShieldCheck, Globe, FileCheck } from 'lucide-react';
import SiteLayout from '../Components/SiteLayout';
import OptimizedImage from '../Components/OptimizedImage';
import Breadcrumbs from '../Components/Breadcrumbs';

export default function About({ services = [], faqs = [] }) {
    const { props } = usePage();
    const site = props.site || {};
    const [openFaq, setOpenFaq] = useState(faqs[0]?.id ?? null);

    const companyName = site.company_name || 'NASIR DIGITAL CONSULTANCY LIMITED';
    const companyNumber = site.company_number || '15349586';
    const jurisdiction = site.registration_jurisdiction || 'Registered in England & Wales';
    const officeAddress = site.office_address || '22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom';
    const businessHours = site.business_hours || 'Monday – Saturday, 9:00 AM – 8:00 PM GMT';
    const interpolate = (tpl) =>
        String(tpl || '')
            .replaceAll('{{company_name}}', companyName)
            .replaceAll('{{company_number}}', companyNumber)
            .replaceAll('{{business_hours}}', businessHours);

    const seoTitle = site.seo_about_title || 'About NDC | Nasir Digital Consultancy Limited';
    const heroEyebrow = site.about_hero_eyebrow || 'About the Firm';
    const heroTitle = site.about_hero_title || 'One consultancy built to replace fragmented digital agencies.';
    const heroSubtitle = interpolate(
        site.about_hero_subtitle ||
            '{{company_name}} exists for ambitious business owners who want senior strategic clarity backed by dedicated in-house video editors, graphic designers, software engineers, and digital marketers — accountable to real commercial outcomes.'
    );
    const heroImage = site.about_hero_image_path || '/images/ndc/hero-boardroom.webp';
    const govEyebrow = site.about_governance_eyebrow || 'Corporate Governance';
    const govHeading = site.about_governance_heading || 'Built on UK compliance, transparent contracts, and full IP ownership.';
    const govCard1Title = site.about_gov_card1_title || 'UK Registered Entity';
    const govCard2Title = site.about_gov_card2_title || 'UK & Global Delivery';
    const govCard2Body = interpolate(
        site.about_gov_card2_body ||
            'Serving British B2B and growth-stage brands alongside international partners with structured reporting and direct communication ({{business_hours}}).'
    );
    const govCard3Title = site.about_gov_card3_title || '100% Client Ownership';
    const govCard3Body =
        site.about_gov_card3_body ||
        'Formal agreements guarantee complete client ownership of custom source code, brand identity systems, design templates, and final video masters upon settlement.';
    const faqEyebrow = site.about_faq_eyebrow || 'Frequently Asked';
    const faqHeading = site.about_faq_heading || 'Clarity before commitment.';
    const faqSubtitle =
        site.about_faq_subtitle ||
        'Direct answers to the operational, legal, and commercial questions executives ask before starting a diagnostic audit.';

    return (
        <SiteLayout headerTone="light">
            <Head title={seoTitle} />

            <section className="bg-obsidian text-[#F7F8F6] py-16 md:py-24 border-b border-white/10">
                <div className="ndc-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                    <div className="lg:col-span-7 space-y-6">
                        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'About & Governance' }]} tone="dark" />
                        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-brass">
                            {heroEyebrow}
                        </p>
                        <h1 className="font-display text-4xl sm:text-5xl md:text-[54px] leading-[1.08] tracking-[-0.02em]">
                            {heroTitle}
                        </h1>
                        <p className="text-[17px] leading-relaxed text-[#A1AAB5] max-w-2xl">
                            {heroSubtitle}
                        </p>
                    </div>
                    <div className="lg:col-span-5">
                        <div className="aspect-[3/2] overflow-hidden border border-white/15">
                            <OptimizedImage
                                src={heroImage}
                                alt="Nasir Digital Consultancy UK advisory boardroom"
                                width="1248"
                                height="832"
                                sizes="(min-width: 1024px) 42vw, 100vw"
                                priority
                                className="w-full h-full object-cover"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Governance & Credentials */}
            <section className="bg-white py-16 md:py-24 border-b border-[#E3E6E2]">
                <div className="ndc-container space-y-12">
                    <div className="max-w-2xl space-y-3">
                        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-forest">
                            {govEyebrow}
                        </p>
                        <h2 className="font-display text-3xl sm:text-4xl text-[#0E1116]">
                            {govHeading}
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-[#F7F8F6] border border-[#E3E6E2] p-8 space-y-3">
                            <ShieldCheck className="w-5 h-5 text-forest" />
                            <h3 className="font-display text-2xl text-[#0E1116]">{govCard1Title}</h3>
                            <p className="text-[14px] leading-relaxed text-[#47505B]">
                                {companyName}, {jurisdiction}. Company No. <strong>{companyNumber}</strong>.
                            </p>
                            <p className="text-[13px] text-[#47505B] pt-1">{officeAddress}</p>
                        </div>

                        <div className="bg-[#F7F8F6] border border-[#E3E6E2] p-8 space-y-3">
                            <Globe className="w-5 h-5 text-forest" />
                            <h3 className="font-display text-2xl text-[#0E1116]">{govCard2Title}</h3>
                            <p className="text-[14px] leading-relaxed text-[#47505B]">
                                {govCard2Body}
                            </p>
                        </div>

                        <div className="bg-[#F7F8F6] border border-[#E3E6E2] p-8 space-y-3">
                            <FileCheck className="w-5 h-5 text-forest" />
                            <h3 className="font-display text-2xl text-[#0E1116]">{govCard3Title}</h3>
                            <p className="text-[14px] leading-relaxed text-[#47505B]">
                                {govCard3Body}
                            </p>
                        </div>
                    </div>

                    <div className="pt-4">
                        <h3 className="font-sans text-[12px] font-semibold uppercase tracking-[0.1em] text-[#47505B] mb-5">
                            Unified Five-Team Structure
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border-t border-l border-[#E3E6E2]">
                            {services.map((service) => (
                                <Link
                                    key={service.slug}
                                    href={`/capabilities#${service.slug}`}
                                    className="p-5 border-r border-b border-[#E3E6E2] hover:bg-[#F7F8F6] transition-colors space-y-2"
                                >
                                    <span className="text-[12px] font-semibold text-[#C6923A]">
                                        {service.pillar_number}
                                    </span>
                                    <p className="font-display text-lg text-[#0E1116] leading-snug">
                                        {service.title}
                                    </p>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* FAQ Accordion */}
            <section id="faq" className="bg-[#F7F8F6] py-16 md:py-24">
                <div className="ndc-container grid grid-cols-1 lg:grid-cols-12 gap-12">
                    <div className="lg:col-span-4 space-y-4">
                        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-forest">
                            {faqEyebrow}
                        </p>
                        <h2 className="font-display text-3xl sm:text-4xl text-[#0E1116]">
                            {faqHeading}
                        </h2>
                        <p className="text-[15px] leading-relaxed text-[#47505B]">
                            {faqSubtitle}
                        </p>
                        <div className="pt-2">
                            <Link
                                href="/audit"
                                className="inline-flex items-center gap-2 bg-forest text-[#F7F8F6] px-6 py-3 rounded-[3px] text-[14px] font-semibold hover:bg-forest-deep transition-colors"
                            >
                                {site.hero_cta_label || 'Book Strategy Audit'}
                                <ArrowUpRight className="w-4 h-4" />
                            </Link>
                        </div>
                    </div>

                    <div className="lg:col-span-8 divide-y divide-[#E3E6E2] border-y border-[#E3E6E2] bg-white">
                        {faqs.map((faq) => {
                            const isOpen = openFaq === faq.id;
                            return (
                                <div key={faq.id}>
                                    <button
                                        type="button"
                                        onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                                        aria-expanded={isOpen}
                                        className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 hover:bg-[#F7F8F6] transition-colors cursor-pointer"
                                    >
                                        <span className="font-display text-xl text-[#0E1116] leading-snug">
                                            {faq.question}
                                        </span>
                                        <ChevronDown
                                            className={`w-5 h-5 text-[#12352C] shrink-0 transition-transform duration-200 ${
                                                isOpen ? 'rotate-180' : ''
                                            }`}
                                        />
                                    </button>
                                    <div className="ndc-accordion-body" data-open={isOpen ? 'true' : 'false'}>
                                        <div className="ndc-accordion-inner">
                                            <div className="px-6 pb-6 text-[15px] leading-relaxed text-[#47505B]">
                                                {faq.answer}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>
        </SiteLayout>
    );
}
