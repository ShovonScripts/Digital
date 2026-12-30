import React, { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, Menu, X, Mail, Phone, MapPin, Clock, PlayCircle } from 'lucide-react';
import BrandLogo from './BrandLogo';

const NAV_LINKS = [
    { label: 'Capabilities', href: '/capabilities' },
    { label: 'Work', href: '/work' },
    { label: 'Insights', href: '/insights' },
    { label: 'Process', href: '/process' },
    { label: 'About', href: '/about' },
];

export default function SiteLayout({ children, headerTone = 'light' }) {
    const { url, props } = usePage();
    const site = props.site || {};
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        setMobileOpen(false);
    }, [url]);

    useEffect(() => {
        if (!mobileOpen) return;
        const onKey = (e) => {
            if (e.key === 'Escape') setMobileOpen(false);
        };
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', onKey);
        };
    }, [mobileOpen]);

    const isDarkHeader = headerTone === 'dark';
    const currentPath = url.split('?')[0];

    const isActive = (href) => {
        if (href === '/') return currentPath === '/';
        return currentPath === href || currentPath.startsWith(`${href}/`);
    };

    const companyName = site.company_name || 'NASIR DIGITAL CONSULTANCY LIMITED';
    const companyNumber = site.company_number || '15349586';
    const jurisdiction = site.registration_jurisdiction || 'Registered in England & Wales';
    const officeAddress = site.office_address || '22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom';
    const email = site.contact_email || 'info@ndc-agency.co.uk';
    const whatsappNumber = site.whatsapp_number || '+44 7449 728800';
    const whatsappLink = site.whatsapp_link || 'https://wa.me/447449728800';
    const businessHours = site.business_hours || 'Monday – Saturday, 9:00 AM – 8:00 PM GMT';
    const footerSummary =
        site.footer_summary ||
        'Senior British consultancy uniting business diagnosis, cinema-grade video production, brand systems, web & mobile engineering, and full-funnel digital marketing.';
    const navCtaLabel = site.nav_cta_label || 'Book Strategy Audit';
    const showInsightsNav = String(site.nav_show_insights ?? '1') !== '0';

    const visibleNavLinks = NAV_LINKS.filter((item) => showInsightsNav || item.href !== '/insights');

    const socialLinks = [
        { label: 'YouTube Channel', href: site.youtube_url, icon: true },
        { label: 'LinkedIn', href: site.linkedin_url },
        { label: 'X / Twitter', href: site.x_url },
        { label: 'Instagram', href: site.instagram_url },
    ].filter((s) => typeof s.href === 'string' && s.href.trim() !== '');

    return (
        <div className="min-h-screen flex flex-col bg-[#F7F8F6] text-[#0E1116]">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:bg-[#12352C] focus:text-[#F7F8F6] focus:px-4 focus:py-2.5 focus:rounded focus:text-sm focus:font-medium"
            >
                Skip to main content
            </a>

            <header
                className={`sticky top-0 z-50 border-b backdrop-blur-xl backdrop-saturate-150 transition-colors duration-200 ${
                    isDarkHeader
                        ? 'bg-[#0E1116]/85 border-white/10 text-[#F7F8F6]'
                        : 'bg-[#F7F8F6]/88 border-[#E3E6E2] text-[#0E1116]'
                }`}
            >
                <div className="ndc-container h-[72px] flex items-center justify-between gap-6">
                    <Link href="/" prefetch aria-label="Nasir Digital Consultancy Home" className="shrink-0 ndc-press">
                        <BrandLogo variant={isDarkHeader ? 'light' : 'dark'} />
                    </Link>

                    <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-9">
                        {visibleNavLinks.map((item) => {
                            const active = isActive(item.href);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    prefetch
                                    className={`relative py-2 text-[14px] font-medium tracking-[0.005em] transition-colors ${
                                        isDarkHeader
                                            ? active
                                                ? 'text-[#F7F8F6]'
                                                : 'text-[#A1AAB5] hover:text-[#F7F8F6]'
                                            : active
                                              ? 'text-[#0E1116]'
                                              : 'text-[#47505B] hover:text-[#0E1116]'
                                    }`}
                                >
                                    {item.label}
                                    {active && (
                                        <span
                                            className={`absolute left-0 right-0 -bottom-[1px] h-[1.5px] ${
                                                isDarkHeader ? 'bg-[#C6923A]' : 'bg-[#12352C]'
                                            }`}
                                        />
                                    )}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="hidden md:flex items-center gap-5">
                        <a
                            href={whatsappLink}
                            target="_blank"
                            rel="noreferrer"
                            className={`text-[13px] font-medium transition-colors ${
                                isDarkHeader ? 'text-[#A1AAB5] hover:text-[#F7F8F6]' : 'text-[#47505B] hover:text-[#0E1116]'
                            }`}
                        >
                            WhatsApp Desk
                        </a>
                        <Link
                            href="/audit"
                            className={`ndc-press inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold tracking-[0.01em] rounded-[2px] ${
                                isDarkHeader
                                    ? 'border border-[#C6923A]/60 bg-[#C6923A]/10 text-[#F7F8F6] hover:bg-[#C6923A] hover:text-[#0E1116] hover:border-[#C6923A]'
                                    : 'bg-[#12352C] text-[#F7F8F6] hover:bg-[#0D2821]'
                            }`}
                        >
                            {navCtaLabel}
                            <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>

                    <button
                        type="button"
                        onClick={() => setMobileOpen((prev) => !prev)}
                        aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                        aria-expanded={mobileOpen}
                        className={`ndc-press md:hidden inline-flex items-center justify-center w-11 h-11 rounded-[2px] border ${
                            isDarkHeader
                                ? 'border-white/15 text-[#F7F8F6] hover:bg-white/10'
                                : 'border-[#E3E6E2] text-[#0E1116] hover:bg-[#ECEEEB]'
                        }`}
                    >
                        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    </button>
                </div>
            </header>

            {mobileOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Mobile Navigation"
                    className="ndc-modal-enter fixed inset-0 z-40 md:hidden bg-[#0E1116] text-[#F7F8F6] pt-[88px] pb-8 px-6 flex flex-col justify-between overflow-y-auto"
                >
                    <nav className="flex flex-col border-t border-white/10">
                        <Link
                            href="/"
                            className="py-5 border-b border-white/10 font-display text-3xl text-[#F7F8F6]"
                        >
                            Home
                        </Link>
                        {visibleNavLinks.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="py-5 border-b border-white/10 font-display text-3xl text-[#F7F8F6] flex items-center justify-between"
                            >
                                <span>{item.label}</span>
                                <ArrowUpRight className="w-5 h-5 text-[#C6923A]" />
                            </Link>
                        ))}
                    </nav>

                    <div className="pt-8 space-y-3.5">
                        <Link
                            href="/audit"
                            className="ndc-press w-full inline-flex items-center justify-center gap-2 bg-[#C6923A] text-[#0E1116] py-3.5 px-5 rounded-[2px] text-[15px] font-semibold"
                        >
                            {navCtaLabel}
                            <ArrowUpRight className="w-4 h-4" />
                        </Link>
                        <a
                            href={whatsappLink}
                            target="_blank"
                            rel="noreferrer"
                            className="ndc-press w-full inline-flex items-center justify-center gap-2 border border-white/20 text-[#F7F8F6] py-3.5 px-5 rounded-[2px] text-[15px] font-medium"
                        >
                            WhatsApp: {whatsappNumber}
                        </a>
                        <p className="text-xs text-[#A1AAB5] pt-2">
                            {companyName} · Company No. {companyNumber}
                        </p>
                    </div>
                </div>
            )}

            <main id="main-content" className="flex-1">
                {children}
            </main>

            <footer className="bg-[#0E1116] text-[#F7F8F6] border-t border-white/10">
                <div className="ndc-container py-16 md:py-20">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-white/10">
                        <div className="md:col-span-5 space-y-5">
                            <BrandLogo variant="light" />
                            <p className="text-[#A1AAB5] text-[15px] leading-relaxed max-w-md">
                                {footerSummary}
                            </p>
                            <div className="pt-2 space-y-1 text-[13px] text-[#A1AAB5]">
                                <p className="text-[#F7F8F6] font-medium">{companyName}</p>
                                <p>
                                    {jurisdiction} · Company No. {companyNumber}
                                </p>
                            </div>
                        </div>

                        <div className="md:col-span-2 space-y-4">
                            <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C6923A]">
                                Firm
                            </h3>
                            <ul className="space-y-2.5 text-[14px] text-[#A1AAB5]">
                                <li>
                                    <Link href="/capabilities" className="hover:text-white transition-colors">
                                        Capabilities
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/work" className="hover:text-white transition-colors">
                                        Work &amp; Blueprints
                                    </Link>
                                </li>
                                {showInsightsNav && (
                                    <li>
                                        <Link href="/insights" className="hover:text-white transition-colors">
                                            Executive Insights
                                        </Link>
                                    </li>
                                )}
                                <li>
                                    <Link href="/process" className="hover:text-white transition-colors">
                                        Operating Process
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/about" className="hover:text-white transition-colors">
                                        About &amp; FAQs
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/audit" className="hover:text-white transition-colors">
                                        Book Strategy Audit
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        <div className="md:col-span-2 space-y-4">
                            <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C6923A]">
                                Governance
                            </h3>
                            <ul className="space-y-2.5 text-[14px] text-[#A1AAB5]">
                                <li>
                                    <Link href="/legal/privacy" className="hover:text-white transition-colors">
                                        Privacy Policy
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/legal/terms" className="hover:text-white transition-colors">
                                        Terms of Service
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/legal/sla" className="hover:text-white transition-colors">
                                        Service Level Agreement
                                    </Link>
                                </li>
                                {socialLinks.map((social) => (
                                    <li key={social.label}>
                                        <a
                                            href={social.href}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                                        >
                                            {social.icon && <PlayCircle className="w-4 h-4 text-[#C6923A]" />}
                                            {social.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="md:col-span-3 space-y-4">
                            <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C6923A]">
                                Executive Desk
                            </h3>
                            <ul className="space-y-3 text-[14px] text-[#A1AAB5]">
                                <li>
                                    <a
                                        href={`mailto:${email}`}
                                        className="inline-flex items-start gap-2.5 hover:text-white transition-colors"
                                    >
                                        <Mail className="w-4 h-4 mt-0.5 text-[#C6923A] shrink-0" />
                                        <span>{email}</span>
                                    </a>
                                </li>
                                <li>
                                    <a
                                        href={whatsappLink}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-start gap-2.5 hover:text-white transition-colors"
                                    >
                                        <Phone className="w-4 h-4 mt-0.5 text-[#C6923A] shrink-0" />
                                        <span>{whatsappNumber}</span>
                                    </a>
                                </li>
                                <li className="inline-flex items-start gap-2.5">
                                    <MapPin className="w-4 h-4 mt-0.5 text-[#C6923A] shrink-0" />
                                    <span className="leading-relaxed">{officeAddress}</span>
                                </li>
                                <li className="inline-flex items-start gap-2.5">
                                    <Clock className="w-4 h-4 mt-0.5 text-[#C6923A] shrink-0" />
                                    <span>{businessHours}</span>
                                </li>
                            </ul>
                        </div>
                    </div>

                    <div className="pt-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[13px] text-[#A1AAB5]">
                        <p>&copy; {new Date().getFullYear()} {companyName}. All rights reserved.</p>
                        <Link href="/admin/login" className="hover:text-white transition-colors">
                            Admin Sign In
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
