import React, { useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Building2,
    FileText,
    Globe,
    Home as HomeIcon,
    Mail,
    Palette,
    Plus,
    RotateCcw,
    Save,
    Send,
    Share2,
    Trash2,
    Upload,
} from 'lucide-react';
import AdminLayout from './AdminLayout';
import { useConfirm } from '../../Components/ConfirmDialog';

const MEDIA_SLOTS = [
    {
        key: 'logo_path',
        label: 'Brand Logo Image (optional)',
        help: 'PNG, JPG, or WebP (max 4MB). Replaces the geometric "N" mark in header, footer, and admin sidebar.',
        accept: 'image/jpeg,image/png,image/webp',
    },
    {
        key: 'favicon_path',
        label: 'Browser Favicon (optional)',
        help: 'PNG, WebP, or ICO (max 512KB). SVG uploads are intentionally blocked for security.',
        accept: 'image/png,image/webp,image/x-icon,.ico',
    },
    {
        key: 'hero_image_path',
        label: 'Homepage Hero Photograph',
        help: 'JPG, PNG, or WebP (max 4MB, landscape 3:2 recommended). Auto-optimized to WebP.',
        accept: 'image/jpeg,image/png,image/webp',
    },
    {
        key: 'about_hero_image_path',
        label: 'About Page Hero Photograph',
        help: 'JPG, PNG, or WebP (max 4MB, landscape 3:2 recommended).',
        accept: 'image/jpeg,image/png,image/webp',
    },
    {
        key: 'default_og_image_path',
        label: 'Default Social Share (OG) Image',
        help: 'JPG, PNG, or WebP (1200×630 recommended). Used when sharing pages on LinkedIn, WhatsApp, or X.',
        accept: 'image/jpeg,image/png,image/webp',
    },
];

const COLOR_FIELDS = [
    { key: 'theme_color_obsidian', label: 'Primary Dark (Obsidian)', fallback: '#0E1116' },
    { key: 'theme_color_forest', label: 'Primary Brand (Forest)', fallback: '#12352C' },
    { key: 'theme_color_forest_deep', label: 'Brand Hover (Forest Deep)', fallback: '#0D2821' },
    { key: 'theme_color_brass', label: 'Accent (Brass)', fallback: '#C6923A' },
    { key: 'theme_color_brass_soft', label: 'Accent Highlight (Brass Soft)', fallback: '#D9AC5B' },
];

const TABS = [
    {
        id: 'identity',
        label: 'Identity & Contact',
        icon: Building2,
        description: 'Legal entity credentials, header wordmark, UK company number, executive contact desk, and availability rail.',
        fields: [
            { key: 'company_name', label: 'Legal Company Name' },
            { key: 'short_name', label: 'Short Brand Name (SEO / Emails)' },
            { key: 'brand_wordmark', label: 'Logo Wordmark Line 1' },
            { key: 'brand_subtitle', label: 'Logo Subtitle Line 2 (optional)' },
            { key: 'company_number', label: 'UK Company Registration Number' },
            { key: 'registration_jurisdiction', label: 'Registration Jurisdiction' },
            { key: 'vat_number', label: 'VAT Registration Number (optional, e.g. GB 123 4567 89)' },
            { key: 'ico_registration_number', label: 'ICO Registration Number (optional, e.g. ZB123456)' },
            { key: 'companies_house_url', label: 'Companies House Public Register Link (optional plain-text link)', type: 'url', wide: true },
            { key: 'office_address', label: 'Registered Office Address', wide: true },
            { key: 'contact_email', label: 'Executive Contact Email', type: 'email' },
            { key: 'whatsapp_number', label: 'WhatsApp / Direct Phone Display' },
            { key: 'whatsapp_link', label: 'WhatsApp URL (https://wa.me/...)', type: 'url' },
            { key: 'business_hours', label: 'Business Hours Label' },
            { key: 'availability_label', label: 'Hero Availability Badge' },
        ],
    },
    {
        id: 'branding',
        label: 'Branding & Media',
        icon: Palette,
        description: 'Upload custom logos, favicons, hero photography, default OG share images, and adjust brand theme hex colors.',
        fields: [],
    },
    {
        id: 'homepage',
        label: 'Homepage',
        icon: HomeIcon,
        description: 'Control every section heading, hero proof item, mandate comparison bullets, and featured visibility on the homepage.',
        fields: [
            { key: 'hero_location_label', label: 'Hero Top Location Label' },
            { key: 'hero_headline_prefix', label: 'Hero Headline — Opening Word(s)' },
            { key: 'hero_headline_emphasis', label: 'Hero Headline — Brass Italic Emphasis' },
            { key: 'hero_headline_suffix', label: 'Hero Headline — Closing Phrase', wide: true },
            { key: 'hero_subcopy', label: 'Hero Supporting Paragraph', type: 'textarea', wide: true },
            { key: 'hero_cta_label', label: 'Primary Hero & Closing CTA Label' },
            { key: 'hero_secondary_cta_label', label: 'Hero Secondary Link Label' },
            { key: 'hero_glass_title', label: 'Hero Photo Caption Title' },
            { key: 'hero_glass_subtitle', label: 'Hero Photo Caption Subtitle' },
            { key: 'hero_showcase_label', label: 'Hero Showcase Play Button Label' },
            { key: 'hero_proof_items_json', label: 'Hero Bottom Proof Items', type: 'proof_items', wide: true },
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
            { key: 'mandate_eyebrow', label: 'Mandate Eyebrow' },
            { key: 'mandate_heading', label: 'Integrated Mandate Section Heading', wide: true },
            { key: 'mandate_subcopy', label: 'Integrated Mandate Section Copy', type: 'textarea', wide: true },
            { key: 'mandate_fragmented_heading', label: 'Left Column Heading (Fragmented Setup)' },
            { key: 'mandate_ndc_heading', label: 'Right Column Heading (NDC Model)' },
            { key: 'mandate_fragmented_bullets', label: 'Fragmented Vendor Bullets (one per line)', type: 'textarea', wide: true },
            { key: 'mandate_ndc_bullets', label: 'NDC Model Bullets (one per line)', type: 'textarea', wide: true },
            { key: 'disciplines_eyebrow', label: 'Disciplines Eyebrow' },
            { key: 'disciplines_link_label', label: 'Disciplines Link Label' },
            { key: 'disciplines_heading', label: 'Disciplines Heading', wide: true },
            { key: 'work_eyebrow', label: 'Work Section Eyebrow' },
            { key: 'work_link_label', label: 'Work Archive Link Label' },
            { key: 'work_heading', label: 'Work Section Heading', wide: true },
            { key: 'work_subcopy', label: 'Work Section Subcopy', type: 'textarea', wide: true },
            { key: 'process_eyebrow', label: 'Process Section Eyebrow' },
            { key: 'process_link_label', label: 'Process Methodology Link Label' },
            { key: 'process_heading', label: 'Process Section Heading', wide: true },
            { key: 'models_eyebrow', label: 'Engagement Models Eyebrow' },
            { key: 'models_heading', label: 'Engagement Models Heading' },
            { key: 'models_subcopy', label: 'Engagement Models Subcopy', wide: true },
            { key: 'testimonials_eyebrow', label: 'Testimonials Eyebrow' },
            { key: 'testimonials_heading', label: 'Testimonials Heading' },
            { key: 'insights_eyebrow', label: 'Insights Section Eyebrow' },
            { key: 'insights_link_label', label: 'Insights Link Label' },
            { key: 'insights_heading', label: 'Insights Section Heading', wide: true },
            { key: 'closing_eyebrow', label: 'Closing Band Eyebrow' },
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
        id: 'subpages',
        label: 'Subpages & Audit',
        icon: FileText,
        description: 'Edit hero copy, callouts, About governance cards, and Strategy Audit dropdown options across all public subpages.',
        fields: [
            { key: 'capabilities_hero_eyebrow', label: '/capabilities Hero Eyebrow' },
            { key: 'capabilities_hero_title', label: '/capabilities Hero Title', wide: true },
            { key: 'capabilities_hero_subtitle', label: '/capabilities Hero Subtitle', type: 'textarea', wide: true },
            { key: 'work_hero_eyebrow', label: '/work Hero Eyebrow' },
            { key: 'work_hero_title', label: '/work Hero Title', wide: true },
            { key: 'work_hero_subtitle', label: '/work Hero Subtitle', type: 'textarea', wide: true },
            { key: 'work_cta_title', label: 'Case Study Detail CTA Heading' },
            { key: 'work_cta_subtitle', label: 'Case Study Detail CTA Subtitle', wide: true },
            { key: 'insights_hero_eyebrow', label: '/insights Hero Eyebrow' },
            { key: 'insights_hero_title', label: '/insights Hero Title', wide: true },
            { key: 'insights_hero_subtitle', label: '/insights Hero Subtitle', type: 'textarea', wide: true },
            { key: 'insights_empty_title', label: '/insights Empty State Title' },
            { key: 'insights_empty_subtitle', label: '/insights Empty State Subtitle', wide: true },
            { key: 'insights_callout_eyebrow', label: 'Article Bottom Callout Eyebrow' },
            { key: 'insights_callout_title', label: 'Article Bottom Callout Title', wide: true },
            { key: 'insights_callout_subtitle', label: 'Article Bottom Callout Subtitle', wide: true },
            { key: 'process_hero_eyebrow', label: '/process Hero Eyebrow' },
            { key: 'process_hero_title', label: '/process Hero Title', wide: true },
            { key: 'process_hero_subtitle', label: '/process Hero Subtitle', type: 'textarea', wide: true },
            { key: 'process_cta_title', label: '/process Closing CTA Title' },
            { key: 'process_cta_label', label: '/process Closing CTA Button' },
            { key: 'process_cta_subtitle', label: '/process Closing CTA Subtitle', wide: true },
            { key: 'about_hero_eyebrow', label: '/about Hero Eyebrow' },
            { key: 'about_hero_title', label: '/about Hero Title', wide: true },
            { key: 'about_hero_subtitle', label: '/about Hero Subtitle (supports {{company_name}})', type: 'textarea', wide: true },
            { key: 'about_governance_eyebrow', label: '/about Governance Eyebrow' },
            { key: 'about_governance_heading', label: '/about Governance Heading', wide: true },
            { key: 'about_gov_card1_title', label: 'Governance Card 1 Title (UK Entity)' },
            { key: 'about_gov_card2_title', label: 'Governance Card 2 Title (Delivery)' },
            { key: 'about_gov_card2_body', label: 'Governance Card 2 Copy (supports {{business_hours}})', type: 'textarea', wide: true },
            { key: 'about_gov_card3_title', label: 'Governance Card 3 Title (IP Ownership)' },
            { key: 'about_gov_card3_body', label: 'Governance Card 3 Copy', type: 'textarea', wide: true },
            { key: 'about_faq_eyebrow', label: '/about FAQ Sidebar Eyebrow' },
            { key: 'about_faq_heading', label: '/about FAQ Sidebar Heading' },
            { key: 'about_faq_subtitle', label: '/about FAQ Sidebar Copy', type: 'textarea', wide: true },
            { key: 'audit_hero_eyebrow', label: '/audit Hero Eyebrow' },
            { key: 'audit_hero_title', label: '/audit Hero Title', wide: true },
            { key: 'audit_hero_subtitle', label: '/audit Hero Subtitle', type: 'textarea', wide: true },
            { key: 'audit_next_heading', label: '/audit "What to Expect Next" Heading' },
            { key: 'audit_next_steps', label: '/audit Next Steps (one per line)', type: 'textarea', wide: true },
            { key: 'audit_business_stages', label: 'Audit Form: Business Stages (one per line)', type: 'textarea', wide: true },
            { key: 'audit_budget_tiers', label: 'Audit Form: Budget Tiers (one per line)', type: 'textarea', wide: true },
            { key: 'audit_timelines', label: 'Audit Form: Kickoff Timelines (one per line)', type: 'textarea', wide: true },
        ],
    },
    {
        id: 'seo',
        label: 'SEO & Analytics',
        icon: Globe,
        description: 'Per-page search engine meta titles & descriptions plus optional Google Analytics 4 telemetry.',
        fields: [
            { key: 'default_seo_title', label: 'Homepage / Default Meta Title', wide: true },
            { key: 'default_seo_description', label: 'Homepage / Default Meta Description', type: 'textarea', wide: true },
            { key: 'seo_capabilities_title', label: '/capabilities Meta Title', wide: true },
            { key: 'seo_capabilities_description', label: '/capabilities Meta Description', type: 'textarea', wide: true },
            { key: 'seo_work_title', label: '/work Meta Title', wide: true },
            { key: 'seo_work_description', label: '/work Meta Description', type: 'textarea', wide: true },
            { key: 'seo_insights_title', label: '/insights Meta Title', wide: true },
            { key: 'seo_insights_description', label: '/insights Meta Description', type: 'textarea', wide: true },
            { key: 'seo_process_title', label: '/process Meta Title', wide: true },
            { key: 'seo_process_description', label: '/process Meta Description', type: 'textarea', wide: true },
            { key: 'seo_about_title', label: '/about Meta Title', wide: true },
            { key: 'seo_about_description', label: '/about Meta Description', type: 'textarea', wide: true },
            { key: 'seo_audit_title', label: '/audit Meta Title', wide: true },
            { key: 'seo_audit_description', label: '/audit Meta Description', type: 'textarea', wide: true },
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
        label: 'Nav, Footer & Emails',
        icon: Share2,
        description: 'Manage social links, header navigation items, footer headings, and outgoing email subject/intro templates.',
        fields: [
            { key: 'youtube_url', label: 'YouTube Channel URL (optional)', type: 'url', placeholder: 'https://www.youtube.com/...' },
            { key: 'linkedin_url', label: 'LinkedIn Company URL (optional)', type: 'url', placeholder: 'https://www.linkedin.com/company/...' },
            { key: 'x_url', label: 'X / Twitter Profile URL (optional)', type: 'url', placeholder: 'https://x.com/...' },
            { key: 'instagram_url', label: 'Instagram Profile URL (optional)', type: 'url', placeholder: 'https://www.instagram.com/...' },
            { key: 'showreel_url', label: 'Showreel Video / Channel URL (optional)', type: 'url', wide: true },
            { key: 'nav_links_json', label: 'Header & Footer Navigation Links', type: 'nav_links', wide: true },
            { key: 'nav_cta_label', label: 'Top Header Primary CTA Label' },
            { key: 'nav_whatsapp_label', label: 'Header WhatsApp Link Label' },
            {
                key: 'nav_show_insights',
                label: 'Display "Insights" Link in Top Navigation & Footer',
                type: 'toggle',
            },
            { key: 'footer_firm_heading', label: 'Footer Column 1 Heading (Firm)' },
            { key: 'footer_governance_heading', label: 'Footer Column 2 Heading (Governance)' },
            { key: 'footer_contact_heading', label: 'Footer Column 3 Heading (Executive Desk)' },
            { key: 'footer_copyright_suffix', label: 'Footer Copyright Suffix' },
            { key: 'footer_summary', label: 'Footer Firm Summary Paragraph', type: 'textarea', wide: true },
            { key: 'email_client_subject', label: 'Client Confirmation Email Subject ({{reference_code}}, {{short_name}})', wide: true },
            { key: 'email_client_heading', label: 'Client Confirmation Email Heading', wide: true },
            { key: 'email_client_intro', label: 'Client Confirmation Email Intro ({{company_name}}, {{business_hours}})', type: 'textarea', wide: true },
            { key: 'email_admin_subject', label: 'Admin Lead Notification Email Subject ({{reference_code}}, {{company_name}})', wide: true },
            { key: 'email_reset_subject', label: 'Admin Password Reset Email Subject', wide: true },
        ],
    },
    {
        id: 'telegram',
        label: 'Telegram Alerts',
        icon: Send,
        description: 'Receive live website visitor alerts, key page activities, Strategy Audit leads, admin logins, and daily summary reports via BotFather.',
        fields: [],
    },
];

function MediaSlotCard({ slot, currentUrl }) {
    const confirm = useConfirm();
    const form = useForm({ slot: slot.key, file: null });

    const submitUpload = (e) => {
        e.preventDefault();
        if (!form.data.file) return;
        form.post('/admin/settings/media', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => form.reset('file'),
        });
    };

    const resetAsset = async () => {
        if (!(await confirm({ title: 'Reset Media Slot', message: `Reset "${slot.label}" to default?`, confirmLabel: 'Reset' }))) return;
        router.delete('/admin/settings/media', {
            data: { slot: slot.key },
            preserveScroll: true,
        });
    };

    return (
        <div className="bg-[#F7F8F6] border border-[#E3E6E2] p-4 flex flex-col sm:flex-row gap-4 justify-between">
            <div className="flex gap-4 items-start min-w-0">
                <div className="w-24 h-16 bg-white border border-[#E3E6E2] shrink-0 flex items-center justify-center overflow-hidden">
                    {currentUrl ? (
                        <img src={currentUrl} alt={slot.label} className="w-full h-full object-contain" />
                    ) : (
                        <span className="text-[10px] text-[#8C96A3] uppercase tracking-[0.08em]">Default SVG</span>
                    )}
                </div>
                <div className="space-y-1 min-w-0">
                    <h3 className="text-[13.5px] font-semibold text-[#0E1116]">{slot.label}</h3>
                    <p className="text-[12px] text-[#5B6470]">{slot.help}</p>
                    {currentUrl && <p className="text-[11px] font-mono text-[#5B6470] truncate">{currentUrl}</p>}
                    {form.errors.file && <p className="text-[12px] text-[#7A231E]">{form.errors.file}</p>}
                </div>
            </div>

            <form onSubmit={submitUpload} className="flex flex-col sm:items-end justify-center gap-2 shrink-0">
                <input
                    type="file"
                    accept={slot.accept}
                    onChange={(e) => form.setData('file', e.target.files?.[0] || null)}
                    className="text-[12px] max-w-[220px]"
                />
                <div className="flex items-center gap-2">
                    <button
                        type="submit"
                        disabled={!form.data.file || form.processing}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#12352C] text-white text-[12px] font-semibold rounded-[2px] disabled:opacity-50 cursor-pointer"
                    >
                        <Upload className="w-3.5 h-3.5" />
                        {form.processing ? 'Uploading...' : 'Upload'}
                    </button>
                    <button
                        type="button"
                        onClick={resetAsset}
                        className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#E3E6E2] bg-white text-[12px] font-medium text-[#47505B] hover:border-[#0E1116] rounded-[2px] cursor-pointer"
                    >
                        <RotateCcw className="w-3.5 h-3.5" /> Reset
                    </button>
                </div>
            </form>
        </div>
    );
}

function ProofItemsEditor({ value, onChange, error }) {
    const items = useMemo(() => {
        try {
            const parsed = JSON.parse(value || '[]');
            return Array.isArray(parsed) && parsed.length > 0 ? parsed : [{ value: '', label: '' }];
        } catch {
            return [{ value: '', label: '' }];
        }
    }, [value]);

    const update = (next) => onChange(JSON.stringify(next));

    return (
        <div className="space-y-2 bg-[#F7F8F6] border border-[#E3E6E2] p-4">
            <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#0E1116]">Hero Bottom Proof Ledger (1–4 items)</span>
                {items.length < 4 && (
                    <button
                        type="button"
                        onClick={() => update([...items, { value: '', label: '' }])}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#12352C] hover:underline cursor-pointer"
                    >
                        <Plus className="w-3.5 h-3.5" /> Add Stat
                    </button>
                )}
            </div>
            {items.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                        type="text"
                        placeholder="Value (e.g. 5 Teams)"
                        value={row.value || ''}
                        onChange={(e) => update(items.map((r, i) => (i === idx ? { ...r, value: e.target.value } : r)))}
                        className="col-span-5 h-9 px-3 bg-white border border-[#E3E6E2] rounded-[2px] text-[13px]"
                    />
                    <input
                        type="text"
                        placeholder="Sublabel (e.g. Strategy to Marketing)"
                        value={row.label || ''}
                        onChange={(e) => update(items.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r)))}
                        className="col-span-6 h-9 px-3 bg-white border border-[#E3E6E2] rounded-[2px] text-[13px]"
                    />
                    <button
                        type="button"
                        aria-label="Remove proof item"
                        disabled={items.length <= 1}
                        onClick={() => update(items.filter((_, i) => i !== idx))}
                        className="col-span-1 h-9 inline-flex items-center justify-center text-[#7A231E] disabled:opacity-30 cursor-pointer"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            ))}
            {error && <p className="text-xs text-[#7A231E]">{error}</p>}
        </div>
    );
}

function NavLinksEditor({ value, onChange, error }) {
    const links = useMemo(() => {
        try {
            const parsed = JSON.parse(value || '[]');
            return Array.isArray(parsed) && parsed.length > 0 ? parsed : [{ label: '', href: '' }];
        } catch {
            return [{ label: '', href: '' }];
        }
    }, [value]);

    const update = (next) => onChange(JSON.stringify(next));

    return (
        <div className="space-y-2 bg-[#F7F8F6] border border-[#E3E6E2] p-4">
            <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#0E1116]">Header &amp; Footer Navigation Links (1–8 items; /path or https://)</span>
                {links.length < 8 && (
                    <button
                        type="button"
                        onClick={() => update([...links, { label: '', href: '/' }])}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#12352C] hover:underline cursor-pointer"
                    >
                        <Plus className="w-3.5 h-3.5" /> Add Link
                    </button>
                )}
            </div>
            {links.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                        type="text"
                        placeholder="Label (e.g. Capabilities)"
                        value={row.label || ''}
                        onChange={(e) => update(links.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r)))}
                        className="col-span-5 h-9 px-3 bg-white border border-[#E3E6E2] rounded-[2px] text-[13px]"
                    />
                    <input
                        type="text"
                        placeholder="/capabilities or https://..."
                        value={row.href || ''}
                        onChange={(e) => update(links.map((r, i) => (i === idx ? { ...r, href: e.target.value } : r)))}
                        className="col-span-6 h-9 px-3 bg-white border border-[#E3E6E2] rounded-[2px] text-[13px] font-mono"
                    />
                    <button
                        type="button"
                        aria-label="Remove nav link"
                        disabled={links.length <= 1}
                        onClick={() => update(links.filter((_, i) => i !== idx))}
                        className="col-span-1 h-9 inline-flex items-center justify-center text-[#7A231E] disabled:opacity-30 cursor-pointer"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            ))}
            {error && <p className="text-xs text-[#7A231E]">{error}</p>}
        </div>
    );
}

function TelegramSettingsPanel({ telegram = {} }) {
    const [testing, setTesting] = useState(false);
    const [sendingReport, setSendingReport] = useState(false);
    const form = useForm({
        enabled: Boolean(telegram.enabled),
        bot_token: '',
        clear_token: false,
        chat_id: telegram.chat_id || '',
        notify_new_visitor: telegram.notify_new_visitor !== false,
        notify_page_activity: telegram.notify_page_activity !== false,
        notify_leads: telegram.notify_leads !== false,
        notify_admin_logins: telegram.notify_admin_logins !== false,
        notify_daily_digest: telegram.notify_daily_digest !== false,
        include_ip: Boolean(telegram.include_ip),
        visit_cooldown_minutes: Number(telegram.visit_cooldown_minutes ?? 30),
        activity_cooldown_minutes: Number(telegram.activity_cooldown_minutes ?? 3),
        daily_report_hour_utc: Number(telegram.daily_report_hour_utc ?? 9),
    });

    const isReady = Boolean(telegram.enabled && telegram.has_token && telegram.chat_id);

    const submit = (e) => {
        e.preventDefault();
        form.patch('/admin/settings/telegram', {
            preserveScroll: true,
            onSuccess: () => form.setData((prev) => ({ ...prev, bot_token: '', clear_token: false })),
        });
    };

    const runTest = () => {
        setTesting(true);
        router.post('/admin/settings/telegram/test', {}, {
            preserveScroll: true,
            onFinish: () => setTesting(false),
        });
    };

    const runDailyReport = () => {
        setSendingReport(true);
        router.post('/admin/settings/telegram/daily-report', {}, {
            preserveScroll: true,
            onFinish: () => setSendingReport(false),
        });
    };

    return (
        <div className="space-y-6">
            {/* BotFather Quick Setup Guide */}
            <div className="bg-[#0E1116] text-[#F7F8F6] border border-white/10 p-6 md:p-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C6923A]">
                            BotFather Setup Guide
                        </p>
                        <h2 className="font-display text-2xl mt-1">Connect your Telegram bot in 60 seconds</h2>
                    </div>
                    <span
                        className={`px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] rounded-[2px] border ${
                            isReady
                                ? 'bg-[#12352C] text-[#D7F0E3] border-[#3E7A5D]'
                                : telegram.has_token && telegram.chat_id
                                  ? 'bg-[#3D3117] text-[#F3D79A] border-[#967128]'
                                  : 'bg-white/10 text-[#C5CCD6] border-white/20'
                        }`}
                    >
                        {isReady ? 'Active & Connected' : telegram.has_token && telegram.chat_id ? 'Credentials Saved (Paused)' : 'Awaiting Bot Token / Chat ID'}
                    </span>
                </div>
                <ol className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13.5px] text-[#D1D7DF] list-decimal list-inside">
                    <li>Open <span className="text-white font-semibold">@BotFather</span> on Telegram, send <code className="bg-white/10 px-1.5 py-0.5 rounded">/newbot</code>, and copy the Bot Token.</li>
                    <li>Search your newly created bot on Telegram and click <span className="text-white font-semibold">Start</span> (or add it to a private group as admin).</li>
                    <li>Find your numeric Chat ID using <span className="text-white font-semibold">@userinfobot</span> (or open <code className="bg-white/10 px-1.5 py-0.5 rounded">api.telegram.org/bot&lt;TOKEN&gt;/getUpdates</code>).</li>
                    <li>Paste both below, save, and click <span className="text-white font-semibold">Send Test Message</span>. Token is encrypted at rest and never exposed on public pages.</li>
                </ol>
            </div>

            <form onSubmit={submit} className="bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#ECEEEB]">
                    <div>
                        <h3 className="font-display text-2xl text-[#0E1116]">Telegram Bot Credentials &amp; Events</h3>
                        <p className="text-[13px] text-[#5B6470] mt-1">
                            Alerts queue asynchronously via Laravel Queue so website visitors never experience latency. Run <code className="bg-[#ECEEEB] px-1">php artisan queue:work</code> (or cron) to dispatch queued visitor alerts.
                        </p>
                    </div>
                    <label className="flex items-center gap-2.5 bg-[#F7F8F6] border border-[#E3E6E2] px-4 py-2.5 rounded-[2px] text-[13.5px] font-semibold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={form.data.enabled}
                            onChange={(e) => form.setData('enabled', e.target.checked)}
                            className="w-4 h-4 accent-[#12352C]"
                        />
                        Enable Telegram Alerts
                    </label>
                </div>

                {Object.keys(form.errors).length > 0 && (
                    <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-3 text-[13px] space-y-1">
                        {Object.values(form.errors).map((msg, i) => (
                            <p key={i}>{msg}</p>
                        ))}
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                        <label htmlFor="tg_bot_token" className="block text-[12px] font-semibold text-[#0E1116]">
                            BotFather Bot Token
                        </label>
                        <input
                            id="tg_bot_token"
                            type="password"
                            autoComplete="new-password"
                            value={form.data.bot_token}
                            onChange={(e) => form.setData('bot_token', e.target.value)}
                            placeholder={
                                telegram.has_token
                                    ? `Saved (${telegram.token_source}, ends ${telegram.token_hint}) — leave blank to keep`
                                    : '123456789:AAHxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'
                            }
                            className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13.5px] font-mono"
                        />
                        {telegram.has_token && telegram.token_source === 'admin' && (
                            <label className="inline-flex items-center gap-2 text-[12px] text-[#7A231E] cursor-pointer pt-1">
                                <input
                                    type="checkbox"
                                    checked={form.data.clear_token}
                                    onChange={(e) => form.setData('clear_token', e.target.checked)}
                                />
                                Remove saved bot token from database
                            </label>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="tg_chat_id" className="block text-[12px] font-semibold text-[#0E1116]">
                            Destination Chat ID (Personal, Group, or @channel)
                        </label>
                        <input
                            id="tg_chat_id"
                            type="text"
                            value={form.data.chat_id}
                            onChange={(e) => form.setData('chat_id', e.target.value)}
                            placeholder="e.g. 123456789 or -1001234567890"
                            className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13.5px] font-mono"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                        { key: 'notify_new_visitor', label: 'New Website Visitor (landing page, source, device/browser)' },
                        { key: 'notify_page_activity', label: 'High-Intent Activity (case studies, insights, /audit, /capabilities)' },
                        { key: 'notify_leads', label: 'Strategy Audit Lead Submissions (instant full brief summary)' },
                        { key: 'notify_admin_logins', label: 'Admin Panel Sign-In Security Alerts' },
                        { key: 'notify_daily_digest', label: 'Daily Website Activity Summary Report (via cron scheduler)' },
                        { key: 'include_ip', label: 'Include Visitor IP Address in alerts (off by default for privacy/GDPR)' },
                    ].map((opt) => (
                        <label
                            key={opt.key}
                            className="flex items-start gap-3 bg-[#F7F8F6] border border-[#E3E6E2] px-4 py-3 text-[13px] text-[#0E1116] cursor-pointer"
                        >
                            <input
                                type="checkbox"
                                checked={Boolean(form.data[opt.key])}
                                onChange={(e) => form.setData(opt.key, e.target.checked)}
                                className="mt-0.5 w-4 h-4 accent-[#12352C] shrink-0"
                            />
                            <span>{opt.label}</span>
                        </label>
                    ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#ECEEEB]">
                    <div className="space-y-1.5">
                        <label htmlFor="tg_visit_cd" className="block text-[12px] font-semibold text-[#0E1116]">
                            Visitor Cooldown (minutes)
                        </label>
                        <input
                            id="tg_visit_cd"
                            type="number"
                            min={5}
                            max={1440}
                            value={form.data.visit_cooldown_minutes}
                            onChange={(e) => form.setData('visit_cooldown_minutes', Number(e.target.value))}
                            className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        <p className="text-[11px] text-[#5B6470]">Prevents duplicate new-visitor pings (5–1440).</p>
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor="tg_act_cd" className="block text-[12px] font-semibold text-[#0E1116]">
                            Activity Cooldown (minutes)
                        </label>
                        <input
                            id="tg_act_cd"
                            type="number"
                            min={1}
                            max={120}
                            value={form.data.activity_cooldown_minutes}
                            onChange={(e) => form.setData('activity_cooldown_minutes', Number(e.target.value))}
                            className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        <p className="text-[11px] text-[#5B6470]">Same visitor + same page alert gap (1–120).</p>
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor="tg_hour" className="block text-[12px] font-semibold text-[#0E1116]">
                            Daily Report Hour (UTC 0–23)
                        </label>
                        <input
                            id="tg_hour"
                            type="number"
                            min={0}
                            max={23}
                            value={form.data.daily_report_hour_utc}
                            onChange={(e) => form.setData('daily_report_hour_utc', Number(e.target.value))}
                            className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        <p className="text-[11px] text-[#5B6470]">9 UTC = 3:00 PM Bangladesh / 9:00 AM GMT.</p>
                    </div>
                </div>

                <div className="pt-4 border-t border-[#E3E6E2] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2.5">
                        <button
                            type="button"
                            disabled={testing || !telegram.has_token || !telegram.chat_id}
                            onClick={runTest}
                            className="ndc-press inline-flex items-center gap-2 border border-[#12352C] text-[#12352C] bg-white px-4 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#EDF5F1] disabled:opacity-50 cursor-pointer"
                        >
                            <Send className="w-3.5 h-3.5" />
                            {testing ? 'Sending...' : 'Send Test Message'}
                        </button>
                        <button
                            type="button"
                            disabled={sendingReport || !telegram.has_token || !telegram.chat_id}
                            onClick={runDailyReport}
                            className="ndc-press inline-flex items-center gap-2 border border-[#E3E6E2] text-[#0E1116] bg-white px-4 py-2.5 rounded-[2px] text-[13px] font-semibold hover:border-[#0E1116] disabled:opacity-50 cursor-pointer"
                        >
                            {sendingReport ? 'Sending...' : 'Send 24h Report Now'}
                        </button>
                    </div>

                    <button
                        type="submit"
                        disabled={form.processing}
                        className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-6 py-3 rounded-[2px] text-[14px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                    >
                        <Save className="w-4 h-4" />
                        {form.processing ? 'Saving...' : 'Save Telegram Settings'}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default function Settings({ settings = {}, telegram = {} }) {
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

    const tabHasErrors = (tab) => {
        if (tab.id === 'branding') {
            return COLOR_FIELDS.some((c) => Boolean(errors[`settings.${c.key}`]));
        }
        return tab.fields.some((f) => Boolean(errors[`settings.${f.key}`]));
    };

    return (
        <AdminLayout
            title="Global CMS & Site Settings"
            subtitle="Single source of truth for brand identity, media uploads, theme colors, homepage/subpage copy, navigation, SEO metadata, and email templates."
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

            {activeTab === 'telegram' ? (
                <TelegramSettingsPanel telegram={telegram} />
            ) : activeTab === 'branding' ? (
                <div className="space-y-6">
                    <div className="bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-4">
                        <div className="pb-3 border-b border-[#ECEEEB]">
                            <h2 className="font-display text-2xl text-[#0E1116]">Brand Media Assets</h2>
                            <p className="text-[13.5px] text-[#5B6470] mt-1">
                                Uploads are validated, re-encoded via GD (EXIF stripped), and applied immediately without losing unsaved text changes.
                            </p>
                        </div>
                        <div className="space-y-3">
                            {MEDIA_SLOTS.map((slot) => (
                                <MediaSlotCard key={slot.key} slot={slot} currentUrl={settings[slot.key] || ''} />
                            ))}
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-6">
                        <div className="pb-3 border-b border-[#ECEEEB]">
                            <h2 className="font-display text-2xl text-[#0E1116]">Brand Theme Colors</h2>
                            <p className="text-[13.5px] text-[#5B6470] mt-1">
                                Validated 6-digit hex palette applied across headers, CTAs, hero surfaces, accents, and browser theme-color.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {COLOR_FIELDS.map((field) => {
                                const val = data.settings[field.key] || field.fallback;
                                const fieldError = errors[`settings.${field.key}`];
                                return (
                                    <div key={field.key} className="bg-[#F7F8F6] border border-[#E3E6E2] p-4 space-y-2">
                                        <label htmlFor={field.key} className="block text-[12px] font-semibold text-[#0E1116]">
                                            {field.label}
                                        </label>
                                        <div className="flex items-center gap-2.5">
                                            <input
                                                type="color"
                                                value={/^#[0-9A-Fa-f]{6}$/.test(val) ? val : field.fallback}
                                                onChange={(e) => updateField(field.key, e.target.value.toUpperCase())}
                                                className="w-10 h-10 p-0.5 border border-[#E3E6E2] bg-white rounded-[2px] cursor-pointer"
                                            />
                                            <input
                                                id={field.key}
                                                type="text"
                                                value={val}
                                                onChange={(e) => updateField(field.key, e.target.value)}
                                                className="flex-1 h-10 px-3 bg-white border border-[#E3E6E2] rounded-[2px] font-mono text-[13px]"
                                            />
                                        </div>
                                        {fieldError && <p className="text-xs text-[#7A231E]">{fieldError}</p>}
                                    </div>
                                );
                            })}
                        </div>

                        <div className="pt-4 border-t border-[#E3E6E2] flex justify-end">
                            <button
                                type="submit"
                                disabled={processing}
                                className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-6 py-3 rounded-[2px] text-[14px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                            >
                                <Save className="w-4 h-4" />
                                {processing ? 'Saving Colors...' : 'Save Theme Colors'}
                            </button>
                        </div>
                    </form>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-6">
                    <div className="pb-4 border-b border-[#ECEEEB]">
                        <h2 className="font-display text-2xl text-[#0E1116] flex items-center gap-2">
                            {currentTab.id === 'social' && <Mail className="w-5 h-5 text-[#C6923A]" />}
                            {currentTab.label}
                        </h2>
                        <p className="text-[13.5px] text-[#5B6470] mt-1">{currentTab.description}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {currentTab.fields.map((field) => {
                            const fieldError = errors[`settings.${field.key}`];

                            if (field.type === 'proof_items') {
                                return (
                                    <div key={field.key} className="md:col-span-2">
                                        <ProofItemsEditor
                                            value={data.settings[field.key] || '[]'}
                                            onChange={(nextJson) => updateField(field.key, nextJson)}
                                            error={fieldError}
                                        />
                                    </div>
                                );
                            }

                            if (field.type === 'nav_links') {
                                return (
                                    <div key={field.key} className="md:col-span-2">
                                        <NavLinksEditor
                                            value={data.settings[field.key] || '[]'}
                                            onChange={(nextJson) => updateField(field.key, nextJson)}
                                            error={fieldError}
                                        />
                                    </div>
                                );
                            }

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
            )}
        </AdminLayout>
    );
}
