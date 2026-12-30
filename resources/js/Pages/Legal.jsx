import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import SiteLayout from '../Components/SiteLayout';
import RichContent from '../Components/RichContent';

export default function Legal({ slug, title, bodyMarkdown = '', seoTitle = null }) {
    const { props } = usePage();
    const site = props.site || {};
    const companyName = site.company_name || 'NASIR DIGITAL CONSULTANCY LIMITED';
    const companyNumber = site.company_number || '15349586';
    const email = site.contact_email || 'info@ndc-agency.co.uk';
    const shortName = site.short_name || 'Nasir Digital Consultancy';

    return (
        <SiteLayout headerTone="light">
            <Head title={seoTitle || `${title} | ${shortName}`} />

            <section className="bg-[#0E1116] text-[#F7F8F6] py-14 md:py-20">
                <div className="ndc-container space-y-4">
                    <Link href="/" className="inline-flex items-center gap-2 text-[13px] text-[#A1AAB5] hover:text-white">
                        <ArrowLeft className="w-4 h-4" />
                        Back to Home
                    </Link>
                    <h1 className="font-display text-4xl sm:text-5xl">{title}</h1>
                    <p className="text-[14px] text-[#A1AAB5]">
                        {companyName} · {site.registration_jurisdiction || 'Registered in England & Wales'} (Company No. {companyNumber})
                    </p>
                </div>
            </section>

            <section className="bg-white py-14 md:py-20">
                <div className="ndc-container max-w-3xl space-y-8">
                    <RichContent content={bodyMarkdown} />

                    <div className="pt-8 border-t border-[#E3E6E2] text-[13px] text-[#47505B]">
                        Questions regarding these policies? Contact{' '}
                        <a href={`mailto:${email}`} className="text-[#12352C] underline">
                            {email}
                        </a>
                        .
                    </div>
                </div>
            </section>
        </SiteLayout>
    );
}
