import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import { Mail, Phone, MapPin, Clock, ShieldCheck } from 'lucide-react';
import SiteLayout from '../Components/SiteLayout';
import AuditFunnelForm from '../Components/AuditFunnelForm';
import Breadcrumbs from '../Components/Breadcrumbs';

const DEFAULT_NEXT_STEPS = [
    'You get an instant NDC- tracking reference on screen.',
    'A senior consultant reviews your website and goals beforehand.',
    'We reply within 1 business day on your preferred channel to arrange a free intro call.',
];

function parseLines(raw, fallback) {
    if (typeof raw !== 'string' || raw.trim() === '') return fallback;
    const lines = raw.split('\n').map((s) => s.trim()).filter(Boolean);
    return lines.length > 0 ? lines : fallback;
}

export default function Audit({ services = [], engagementModels = [], preselectedService = '', preselectedModel = '' }) {
    const { props } = usePage();
    const site = props.site || {};

    const email = site.contact_email || 'info@ndc-agency.co.uk';
    const whatsappNumber = site.whatsapp_number || '+44 7449 728800';
    const whatsappLink = site.whatsapp_link || 'https://wa.me/447449728800';
    const officeAddress = site.office_address || '22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom';
    const businessHours = site.business_hours || 'Monday – Saturday, 9:00 AM – 8:00 PM GMT';
    const companyNumber = site.company_number || '15349586';
    const companyName = site.company_name || 'NASIR DIGITAL CONSULTANCY LIMITED';
    const seoTitle = site.seo_audit_title || 'Book a Strategy Audit | Nasir Digital Consultancy (NDC)';
    const eyebrow = site.audit_hero_eyebrow || 'Free Consultation & Review';
    const headline = site.audit_hero_title || 'Book Your Free Business & Digital Review';
    const subcopy =
        site.audit_hero_subtitle ||
        'Takes about 90 seconds — no cost and no obligation. Share what you want to improve, and a senior consultant will review your site and reply within one business day.';
    const nextHeading = site.audit_next_heading || 'What Happens Next (100% Free)';
    const nextSteps = parseLines(site.audit_next_steps, DEFAULT_NEXT_STEPS);

    return (
        <SiteLayout headerTone="light">
            <Head title={seoTitle} />

            <section className="bg-[#0E1116] text-[#F7F8F6] py-14 md:py-20 border-b border-white/10">
                <div className="ndc-container space-y-4">
                    <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Free Audit & Contact' }]} tone="dark" />
                    <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#C6923A]">
                        {eyebrow}
                    </p>
                    <h1 className="font-display text-4xl sm:text-5xl leading-[1.08] tracking-[-0.02em] max-w-3xl">
                        {headline}
                    </h1>
                    <p className="text-[17px] leading-relaxed text-[#A1AAB5] max-w-2xl">
                        {subcopy}
                    </p>
                </div>
            </section>

            <section className="bg-[#F7F8F6] py-14 md:py-20">
                <div className="ndc-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                    <div className="lg:col-span-8">
                        <AuditFunnelForm
                            services={services}
                            engagementModels={engagementModels}
                            preselectedService={preselectedService}
                            preselectedModel={preselectedModel}
                        />
                    </div>

                    <aside className="lg:col-span-4 space-y-6">
                        <div className="bg-[#12352C] text-[#F7F8F6] p-7 space-y-5">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#C6923A]">
                                {site.footer_contact_heading || 'Direct Contact'}
                            </p>
                            <div className="space-y-4 text-[14px]">
                                <a
                                    href={`mailto:${email}`}
                                    className="flex items-start gap-3 hover:text-[#D9AC5B] transition-colors"
                                >
                                    <Mail className="w-4 h-4 mt-0.5 text-[#C6923A] shrink-0" />
                                    <span>{email}</span>
                                </a>
                                <a
                                    href={whatsappLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex items-start gap-3 hover:text-[#D9AC5B] transition-colors"
                                >
                                    <Phone className="w-4 h-4 mt-0.5 text-[#C6923A] shrink-0" />
                                    <span>{whatsappNumber} (WhatsApp &amp; Direct)</span>
                                </a>
                                <div className="flex items-start gap-3 text-[#D6DDD9]">
                                    <MapPin className="w-4 h-4 mt-0.5 text-[#C6923A] shrink-0" />
                                    <span className="leading-relaxed">{officeAddress}</span>
                                </div>
                                <div className="flex items-start gap-3 text-[#D6DDD9]">
                                    <Clock className="w-4 h-4 mt-0.5 text-[#C6923A] shrink-0" />
                                    <span>{businessHours}</span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white border border-[#E3E6E2] p-7 space-y-4">
                            <div className="flex items-center gap-2 text-[13px] font-semibold text-[#12352C]">
                                <ShieldCheck className="w-4 h-4" />
                                {nextHeading}
                            </div>
                            <ol className="space-y-3 text-[14px] text-[#47505B] leading-relaxed list-decimal list-inside">
                                {nextSteps.map((stepText, idx) => (
                                    <li key={idx}>{stepText}</li>
                                ))}
                            </ol>
                            <p className="pt-3 border-t border-[#E3E6E2] text-[12px] text-[#47505B]">
                                All submissions are confidential under {companyName} (UK Company No. {companyNumber}).
                            </p>
                        </div>
                    </aside>
                </div>
            </section>
        </SiteLayout>
    );
}
