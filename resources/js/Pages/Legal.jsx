import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import SiteLayout from '../Components/SiteLayout';

export default function Legal({ slug, title, site = {} }) {
    const companyName = site.company_name || 'NASIR DIGITAL CONSULTANCY LIMITED';
    const companyNumber = site.company_number || '15349586';
    const officeAddress = site.office_address || '22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom';
    const email = site.contact_email || 'info@ndc-agency.co.uk';

    return (
        <SiteLayout headerTone="light">
            <Head title={`${title} | Nasir Digital Consultancy`} />

            <section className="bg-[#0E1116] text-[#F7F8F6] py-14 md:py-20">
                <div className="ndc-container space-y-4">
                    <Link href="/" className="inline-flex items-center gap-2 text-[13px] text-[#A1AAB5] hover:text-white">
                        <ArrowLeft className="w-4 h-4" />
                        Back to Home
                    </Link>
                    <h1 className="font-display text-4xl sm:text-5xl">{title}</h1>
                    <p className="text-[14px] text-[#A1AAB5]">
                        {companyName} · Registered in England &amp; Wales (Company No. {companyNumber})
                    </p>
                </div>
            </section>

            <section className="bg-white py-14 md:py-20">
                <div className="ndc-container max-w-3xl space-y-8 text-[15px] leading-relaxed text-[#47505B]">
                    {slug === 'privacy' && (
                        <>
                            <p>
                                {companyName} respects your privacy and handles all business inquiry data in accordance with UK GDPR and the Data Protection Act 2018.
                            </p>
                            <div className="space-y-3">
                                <h2 className="font-display text-2xl text-[#0E1116]">1. Data We Collect</h2>
                                <p>
                                    When you submit a Strategy Audit brief, we collect your name, work email, company name, optional website and phone number, selected disciplines, indicative investment range, timeline, and project brief solely to evaluate and respond to your inquiry.
                                </p>
                            </div>
                            <div className="space-y-3">
                                <h2 className="font-display text-2xl text-[#0E1116]">2. Confidentiality &amp; Storage</h2>
                                <p>
                                    We never sell, rent, or distribute inquiry data to third-party brokers. Records are stored securely and restricted strictly to authorized NDC consultants. You may request access to or deletion of your submission at any time by emailing <a href={`mailto:${email}`} className="text-[#12352C] underline">{email}</a>.
                                </p>
                            </div>
                        </>
                    )}

                    {slug === 'terms' && (
                        <>
                            <p>
                                These Terms govern access to the website and advisory engagements contracted with {companyName} ({officeAddress}).
                            </p>
                            <div className="space-y-3">
                                <h2 className="font-display text-2xl text-[#0E1116]">1. Proposals &amp; Statements of Work</h2>
                                <p>
                                    Information published on this website describes our capabilities and representative blueprints. Every commercial engagement is formalized through a dedicated written Statement of Work (SOW) specifying scope, milestones, pricing, and delivery timelines.
                                </p>
                            </div>
                            <div className="space-y-3">
                                <h2 className="font-display text-2xl text-[#0E1116]">2. Intellectual Property Ownership</h2>
                                <p>
                                    Upon full and final settlement of invoices for an agreed milestone, all custom deliverables — including application source code, approved brand designs, and final video masters — transfer to the client entity in accordance with the signed SOW.
                                </p>
                            </div>
                        </>
                    )}

                    {slug === 'sla' && (
                        <>
                            <p>
                                Our Service Level Agreement reflects our operational commitment to responsive executive communication and structured multi-team delivery.
                            </p>
                            <div className="space-y-3">
                                <h2 className="font-display text-2xl text-[#0E1116]">1. Operating Hours &amp; Response Targets</h2>
                                <p>
                                    Standard operating hours are Monday through Saturday, 9:00 AM – 8:00 PM GMT. New Strategy Audit briefs receive a consultant response within 1 business day. Active retainer clients receive prioritized status updates and scheduled weekly reviews.
                                </p>
                            </div>
                            <div className="space-y-3">
                                <h2 className="font-display text-2xl text-[#0E1116]">2. Revision &amp; Quality Standards</h2>
                                <p>
                                    All creative, video, and software deliverables pass internal quality review prior to client staging delivery. Revision windows and acceptance criteria are explicitly defined within each project Statement of Work.
                                </p>
                            </div>
                        </>
                    )}

                    <div className="pt-8 border-t border-[#E3E6E2] text-[13px]">
                        Questions regarding these policies? Contact <a href={`mailto:${email}`} className="text-[#12352C] underline">{email}</a>.
                    </div>
                </div>
            </section>
        </SiteLayout>
    );
}
