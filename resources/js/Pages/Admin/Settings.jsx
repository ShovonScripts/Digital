import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { Building2, Globe, Home as HomeIcon, Save, Share2 } from 'lucide-react';
import AdminLayout from './AdminLayout';

const TABS = [
    {
        id: 'identity',
        label: 'Identity & Contact',
        icon: Building2,
        description: 'Legal entity credentials, UK company number, executive contact desk, and availability rail.',
        fields: [
            { key: 'company_name', label: 'Legal Company Name' },
            { key: 'short_name', label: 'Short Brand Name' },
            { key: 'company_number', label: 'UK Company Registration Number' },
            { key: 'registration_jurisdiction', label: 'Registration Jurisdiction' },
            { key: 'office_address', label: 'Registered Office Address', wide: true },
            { key: 'contact_email', label: 'Executive Contact Email', type: 'email' },
            { key: 'whatsapp_number', label: 'WhatsApp / Direct Phone Display' },
            { key: 'whatsapp_link', label: 'WhatsApp URL (https://wa.me/...)', type: 'url' },
            { key: 'business_hours', label: 'Business Hours Label' },
            { key: 'availability_label', label: 'Hero Availability Badge' },
        ],
    },
    {
        id: 'homepage',
        label: 'Homepage Content',
        icon: HomeIcon,
        description: 'Control homepage hero messaging, mandate positioning, closing CTA copy, and featured content visibility.',
        fields: [
            { key: 'hero_headline_prefix', label: 'Hero Headline — Opening Word(s)' },
            { key: 'hero_headline_emphasis', label: 'Hero Headline — Brass Italic Emphasis' },
            { key: 'hero_headline_suffix', label: 'Hero Headline — Closing Phrase', wide: true },
            { key: 'hero_subcopy', label: 'Hero Supporting Paragraph', type: 'textarea', wide: true },
            { key: 'hero_cta_label', label: 'Primary Hero & Closing CTA Label' },
            {
                key: 'homepage_work_limit',
                label: 'Featured Work Cards Shown on Homepage',
                type: 'select',
                options: [
                    { value: '2', label: '2 Projects' },
                    { value: '3', label: '3 Projects' },
                    { value: '4', label: '4 Projects (Recommended)' },
                    { value: '5', label: '5 Projects' },
                    { value: '6', label: '6 Projects' },
                ],
            },
            { key: 'mandate_heading', label: 'Integrated Mandate Section Heading', wide: true },
            { key: 'mandate_subcopy', label: 'Integrated Mandate Section Copy', type: 'textarea', wide: true },
            { key: 'closing_heading', label: 'Closing Executive Band Heading', wide: true },
            { key: 'closing_subcopy', label: 'Closing Executive Band Copy', type: 'textarea', wide: true },
            {
                key: 'homepage_show_testimonials',
                label: 'Show Verified Testimonials Band (when verified endorsements exist)',
                type: 'toggle',
            },
            {
                key: 'homepage_show_insights',
                label: 'Show Latest Executive Briefings Band (when published articles exist)',
                type: 'toggle',
            },
        ],
    },
    {
        id: 'seo',
        label: 'SEO & Analytics',
        icon: Globe,
        description: 'Configure default homepage search engine metadata and optional external Google Analytics 4 telemetry.',
        fields: [
            { key: 'default_seo_title', label: 'Default Site & Homepage Meta Title', wide: true },
            { key: 'default_seo_description', label: 'Default Site & Homepage Meta Description', type: 'textarea', wide: true },
            {
                key: 'ga4_measurement_id',
                label: 'Google Analytics 4 Measurement ID (optional, e.g. G-XXXXXXXXXX)',
                placeholder: 'Leave blank to use NDC first-party analytics only',
                wide: true,
            },
        ],
    },
    {
        id: 'social',
        label: 'Social, Footer & Navigation',
        icon: Share2,
        description: 'Manage verified external social profiles (blank links are hidden automatically), footer summary, and header navigation.',
        fields: [
            { key: 'youtube_url', label: 'YouTube Channel URL (optional)', type: 'url', placeholder: 'https://www.youtube.com/...' },
            { key: 'linkedin_url', label: 'LinkedIn Company URL (optional)', type: 'url', placeholder: 'https://www.linkedin.com/company/...' },
            { key: 'x_url', label: 'X / Twitter Profile URL (optional)', type: 'url', placeholder: 'https://x.com/...' },
            { key: 'instagram_url', label: 'Instagram Profile URL (optional)', type: 'url', placeholder: 'https://www.instagram.com/...' },
            { key: 'showreel_url', label: 'Showreel Video / Channel URL (optional)', type: 'url', wide: true },
            { key: 'footer_summary', label: 'Footer Firm Summary Paragraph', type: 'textarea', wide: true },
            { key: 'nav_cta_label', label: 'Top Header Primary CTA Label' },
            {
                key: 'nav_show_insights',
                label: 'Display "Insights" Link in Top Navigation & Footer',
                type: 'toggle',
            },
        ],
    },
];

export default function Settings({ settings = {} }) {
    const [activeTab, setActiveTab] = useState('identity');
    const { data, setData, patch, processing, errors } = useForm({
        settings: { ...settings },
    });

    const updateField = (key, value) => {
        setData('settings', {
            ...data.settings,
            [key]: value,
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        patch('/admin/settings', { preserveScroll: true });
    };

    const currentTab = TABS.find((t) => t.id === activeTab) || TABS[0];

    const tabHasErrors = (tab) => tab.fields.some((f) => Boolean(errors[`settings.${f.key}`]));

    return (
        <AdminLayout
            title="Global CMS & Site Settings"
            subtitle="Single source of truth for brand identity, homepage messaging, SEO defaults, social profiles, footer, and navigation."
        >
            <Head title="Site Settings | NDC Admin" />

            {/* Section Tabs */}
            <div className="flex flex-wrap gap-2">
                {TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = tab.id === activeTab;
                    const hasError = tabHasErrors(tab);
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold rounded-[2px] border transition-colors cursor-pointer ${
                                active
                                    ? 'bg-[#0E1116] text-[#F7F8F6] border-[#0E1116]'
                                    : 'bg-white text-[#47505B] border-[#E3E6E2] hover:border-[#0E1116]'
                            }`}
                        >
                            <Icon className={`w-4 h-4 ${active ? 'text-[#C6923A]' : ''}`} />
                            <span>{tab.label}</span>
                            {hasError && <span className="w-2 h-2 rounded-full bg-red-500" aria-label="Validation error" />}
                        </button>
                    );
                })}
            </div>

            <form onSubmit={handleSubmit} className="bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-6">
                <div className="pb-4 border-b border-[#ECEEEB]">
                    <h2 className="font-display text-2xl text-[#0E1116]">{currentTab.label}</h2>
                    <p className="text-[13.5px] text-[#5B6470] mt-1">{currentTab.description}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {currentTab.fields.map((field) => {
                        const fieldError = errors[`settings.${field.key}`];

                        if (field.type === 'toggle') {
                            const checked = String(data.settings[field.key] ?? '1') === '1';
                            return (
                                <div key={field.key} className="md:col-span-2 bg-[#F7F8F6] border border-[#E3E6E2] px-4 py-3.5 flex items-center justify-between gap-4">
                                    <label htmlFor={field.key} className="text-[13.5px] font-medium text-[#0E1116] cursor-pointer">
                                        {field.label}
                                    </label>
                                    <input
                                        id={field.key}
                                        type="checkbox"
                                        checked={checked}
                                        onChange={(e) => updateField(field.key, e.target.checked ? '1' : '0')}
                                        className="w-4 h-4 accent-[#12352C] cursor-pointer shrink-0"
                                    />
                                </div>
                            );
                        }

                        if (field.type === 'select') {
                            return (
                                <div key={field.key} className={`space-y-1.5 ${field.wide ? 'md:col-span-2' : ''}`}>
                                    <label htmlFor={field.key} className="block text-[12px] font-semibold text-[#0E1116]">
                                        {field.label}
                                    </label>
                                    <select
                                        id={field.key}
                                        value={String(data.settings[field.key] ?? '4')}
                                        onChange={(e) => updateField(field.key, e.target.value)}
                                        className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px] bg-white"
                                    >
                                        {field.options.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                    {fieldError && <p className="text-xs text-[#7A231E]">{fieldError}</p>}
                                </div>
                            );
                        }

                        if (field.type === 'textarea') {
                            return (
                                <div key={field.key} className={`space-y-1.5 ${field.wide ? 'md:col-span-2' : ''}`}>
                                    <label htmlFor={field.key} className="block text-[12px] font-semibold text-[#0E1116]">
                                        {field.label}
                                    </label>
                                    <textarea
                                        id={field.key}
                                        rows={3}
                                        value={data.settings[field.key] || ''}
                                        placeholder={field.placeholder || ''}
                                        onChange={(e) => updateField(field.key, e.target.value)}
                                        className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[14px] leading-relaxed"
                                    />
                                    {fieldError && <p className="text-xs text-[#7A231E]">{fieldError}</p>}
                                </div>
                            );
                        }

                        return (
                            <div key={field.key} className={`space-y-1.5 ${field.wide ? 'md:col-span-2' : ''}`}>
                                <label htmlFor={field.key} className="block text-[12px] font-semibold text-[#0E1116]">
                                    {field.label}
                                </label>
                                <input
                                    id={field.key}
                                    type={field.type || 'text'}
                                    value={data.settings[field.key] || ''}
                                    placeholder={field.placeholder || ''}
                                    onChange={(e) => updateField(field.key, e.target.value)}
                                    className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                                />
                                {fieldError && <p className="text-xs text-[#7A231E]">{fieldError}</p>}
                            </div>
                        );
                    })}
                </div>

                <div className="pt-4 border-t border-[#E3E6E2] flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[12.5px] text-[#5B6470]">
                        Saving updates all sections cleanly and refreshes the public content cache immediately.
                    </p>
                    <button
                        type="submit"
                        disabled={processing}
                        className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-6 py-3 rounded-[2px] text-[14px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                    >
                        <Save className="w-4 h-4" />
                        {processing ? 'Saving Settings...' : 'Save Global Settings'}
                    </button>
                </div>
            </form>
        </AdminLayout>
    );
}
