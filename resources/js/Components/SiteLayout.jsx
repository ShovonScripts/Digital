import React, { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, Menu, X, Mail, Phone, MapPin, Clock, PlayCircle, Search, ShieldCheck } from 'lucide-react';
import BrandLogo from './BrandLogo';
import CookieConsentBanner from './CookieConsentBanner';
import PublicSearchModal from './PublicSearchModal';
import BackToTopAndMobileCta from './BackToTopAndMobileCta';
import { useFocusTrap } from '../hooks/useFocusTrap';

const DEFAULT_NAV_LINKS = [
    { label: 'Services', href: '/capabilities' },
    { label: 'Work', href: '/work' },
    { label: 'How We Work', href: '/process' },
    { label: 'Insights', href: '/insights' },
    { label: 'About', href: '/about' },
    { label: 'Contact', href: '/audit' },
];

function parseNavLinks(raw) {
    if (typeof raw !== 'string' || raw.trim() === '') return DEFAULT_NAV_LINKS;
    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_NAV_LINKS;
        const safe = parsed.filter(
            (item) =>
                item &&
                typeof item.label === 'string' &&
                typeof item.href === 'string' &&
                item.label.trim() !== '' &&
                ((item.href.startsWith('/') && !item.href.startsWith('//')) || /^https?:\/\//i.test(item.href))
        );
        return safe.length > 0 ? safe : DEFAULT_NAV_LINKS;
    } catch {
        return DEFAULT_NAV_LINKS;
    }
}

export default function SiteLayout({ children, headerTone = 'light' }) {
    const { url, props } = usePage();
    const site = props.site || {};
    const [mobileOpen, setMobileOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [showCookiePrefs, setShowCookiePrefs] = useState(false);
    const ga4Configured = typeof site.ga4_measurement_id === 'string' && /^G-[A-Z0-9]{4,20}$/.test(site.ga4_measurement_id.trim());

    const mobileDrawerRef = useFocusTrap(mobileOpen, {
        onEscape: () => setMobileOpen(false),
    });

    useEffect(() => {
        setMobileOpen(false);
        setSearchOpen(false);
    }, [url]);

    useEffect(() => {
        const onKey = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setSearchOpen((v) => !v);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    const isDarkHeader = headerTone === 'dark';
    const currentPath = url.split('?')[0];

    const isActive = (href) => {
        if (href === '/') return currentPath === '/';
        return currentPath === href || currentPath.startsWith(`${href}/`);
    };

    const companyName = site.company_name || 'NASIR DIGITAL CONSULTANCY LIMITED';
    const companyNumber = site.company_number || '15349586';
    const jurisdiction = site.registration_jurisdiction || 'Registered in England & Wales';
    const vatNumber = typeof site.vat_number === 'string' ? site.vat_number.trim() : '';
    const icoNumber = typeof site.ico_registration_number === 'string' ? site.ico_registration_number.trim() : '';
    const companiesHouseUrlRaw = typeof site.companies_house_url === 'string' ? site.companies_house_url.trim() : '';
    const companiesHouseUrl = /^https?:\/\//i.test(companiesHouseUrlRaw) ? companiesHouseUrlRaw : '';
    const officeAddress = site.office_address || '22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom';
    const email = site.contact_email || 'info@ndc-agency.co.uk';
    const whatsappNumber = site.whatsapp_number || '+44 7449 728800';
    const whatsappLink = site.whatsapp_link || 'https://wa.me/447449728800';
    const businessHours = site.business_hours || 'Monday – Saturday, 9:00 AM – 8:00 PM GMT';
    const footerSummary =
        site.footer_summary ||
        'UK-registered digital consultancy uniting business strategy, video production, brand design, website & app development, and online marketing in one team.';
    const navCtaLabel = site.nav_cta_label || 'Book Free Audit';
    const navWhatsappLabel = site.nav_whatsapp_label || 'WhatsApp';
    const footerFirmHeading = site.footer_firm_heading || 'Navigation';
    const footerGovernanceHeading = site.footer_governance_heading || 'Policies & Social';
    const footerContactHeading = site.footer_contact_heading || 'Contact Us';
    const footerCopyrightSuffix = site.footer_copyright_suffix || 'All rights reserved.';
    const showInsightsNav = String(site.nav_show_insights ?? '1') !== '0';
    const hasPublishedInsights = props.hasPublishedInsights !== false;

    const visibleNavLinks = parseNavLinks(site.nav_links_json).filter(
        (item) => (showInsightsNav && hasPublishedInsights) || item.href !== '/insights'
    );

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
                        ? 'bg-obsidian/85 border-white/10 text-[#F7F8F6]'
                        : 'bg-[#F7F8F6]/88 border-[#E3E6E2] text-obsidian'
                }`}
            >
                <div className="ndc-container h-[72px] flex items-center justify-between gap-6">
                    <Link href="/" prefetch aria-label="Nasir Digital Consultancy Home" className="shrink-0 ndc-press">
                        <BrandLogo variant={isDarkHeader ? 'light' : 'dark'} />
                    </Link>

                    <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-5 xl:gap-8 shrink-0">
                        {visibleNavLinks.map((item) => {
                            const active = isActive(item.href);
                            const isExternal = /^https?:\/\//i.test(item.href);
                            const linkClass = `relative py-2 text-[14px] font-medium tracking-[0.005em] whitespace-nowrap transition-colors ${
                                isDarkHeader
                                    ? active
                                        ? 'text-[#F7F8F6]'
                                        : 'text-[#A1AAB5] hover:text-[#F7F8F6]'
                                    : active
                                      ? 'text-obsidian'
                                      : 'text-[#47505B] hover:text-obsidian'
                            }`;
                            return isExternal ? (
                                <a key={item.href} href={item.href} target="_blank" rel="noreferrer" className={linkClass}>
                                    {item.label}
                                </a>
                            ) : (
                                <Link key={item.href} href={item.href} prefetch className={linkClass}>
                                    {item.label}
                                    {active && (
                                        <span
                                            className={`absolute left-0 right-0 -bottom-[1px] h-[1.5px] ${
                                                isDarkHeader ? 'bg-brass' : 'bg-forest'
                                            }`}
                                        />
                                    )}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="hidden lg:flex items-center gap-3 xl:gap-4 shrink-0">
                        <button
                            type="button"
                            onClick={() => setSearchOpen(true)}
                            aria-label="Search site (Ctrl+K)"
                            title="Search site (Ctrl+K)"
                            className={`ndc-press inline-flex items-center gap-2 px-2.5 h-9 rounded-[2px] border text-[12.5px] cursor-pointer ${
                                isDarkHeader
                                    ? 'border-white/15 bg-white/5 text-[#A1AAB5] hover:text-white hover:border-white/35'
                                    : 'border-[#E3E6E2] bg-white/80 text-[#47505B] hover:text-obsidian hover:border-[#12352C]'
                            }`}
                        >
                            <Search className="w-3.5 h-3.5 shrink-0" />
                            <kbd className="hidden xl:inline font-mono text-[10px] opacity-80">Ctrl K</kbd>
                        </button>
                        <a
                            href={whatsappLink}
                            target="_blank"
                            rel="noreferrer"
                            className={`inline-flex text-[13px] font-medium whitespace-nowrap transition-colors ${
                                isDarkHeader ? 'text-[#A1AAB5] hover:text-[#F7F8F6]' : 'text-[#47505B] hover:text-obsidian'
                            }`}
                        >
                            {navWhatsappLabel}
                        </a>
                        <Link
                            href="/audit"
                            className={`ndc-press inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold tracking-[0.01em] whitespace-nowrap rounded-[2px] ${
                                isDarkHeader
                                    ? 'border border-brass/60 bg-brass/10 text-[#F7F8F6] hover:bg-brass hover:text-obsidian hover:border-brass'
                                    : 'bg-forest text-[#F7F8F6] hover:bg-forest-deep'
                            }`}
                        >
                            {navCtaLabel}
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        </Link>
                    </div>

                    <div className="flex items-center gap-2 lg:hidden">
                        <button
                            type="button"
                            onClick={() => setSearchOpen(true)}
                            aria-label="Search site"
                            className={`ndc-press inline-flex items-center justify-center w-11 h-11 rounded-[2px] border cursor-pointer ${
                                isDarkHeader
                                    ? 'border-white/15 text-[#F7F8F6] hover:bg-white/10'
                                    : 'border-[#E3E6E2] text-[#0E1116] hover:bg-[#ECEEEB]'
                            }`}
                        >
                            <Search className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setMobileOpen((prev) => !prev)}
                            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                            aria-expanded={mobileOpen}
                            className={`ndc-press inline-flex items-center justify-center w-11 h-11 rounded-[2px] border cursor-pointer ${
                                isDarkHeader
                                    ? 'border-white/15 text-[#F7F8F6] hover:bg-white/10'
                                    : 'border-[#E3E6E2] text-[#0E1116] hover:bg-[#ECEEEB]'
                            }`}
                        >
                            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                        </button>
                    </div>
                </div>
            </header>

            {mobileOpen && (
                <div
                    ref={mobileDrawerRef}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Mobile Navigation"
                    className="no-print ndc-modal-enter fixed inset-0 z-40 lg:hidden bg-[#0E1116] text-[#F7F8F6] pt-[88px] pb-8 px-6 flex flex-col justify-between overflow-y-auto"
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

            <footer className="bg-obsidian text-[#F7F8F6] border-t border-white/10 pb-20 lg:pb-0">
                <div className="ndc-container py-16 md:py-20">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-white/10">
                        <div className="md:col-span-5 space-y-5">
                            <BrandLogo variant="light" />
                            <p className="text-[#A1AAB5] text-[15px] leading-relaxed max-w-md">
                                {footerSummary}
                            </p>
                            <div className="pt-2 space-y-2.5 text-[13px] text-[#A1AAB5]">
                                <div className="space-y-1">
                                    <p className="text-[#F7F8F6] font-medium">{companyName}</p>
                                    <p>
                                        {jurisdiction} · Company No. {companyNumber}
                                    </p>
                                    {(vatNumber || icoNumber) && (
                                        <p className="text-[12.5px] text-[#A1AAB5]">
                                            {vatNumber && <span>VAT Reg. No. {vatNumber}</span>}
                                            {vatNumber && icoNumber && <span className="mx-2 text-white/25">·</span>}
                                            {icoNumber && <span>ICO Reg. No. {icoNumber}</span>}
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center gap-3 pt-1">
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-white/15 bg-white/5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#F7F8F6] rounded-[2px]">
                                        <ShieldCheck className="w-3.5 h-3.5 text-[#C6923A] shrink-0" aria-hidden="true" />
                                        UK Registered · Co. No. {companyNumber}
                                    </span>
                                    {companiesHouseUrl && (
                                        <a
                                            href={companiesHouseUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#D9AC5B] hover:text-white underline underline-offset-4 decoration-[#C6923A]/50 transition-colors"
                                        >
                                            Verify on Companies House
                                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                        </a>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="md:col-span-2 space-y-4">
                            <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-brass">
                                {footerFirmHeading}
                            </h3>
                            <ul className="space-y-2.5 text-[14px] text-[#A1AAB5]">
                                {visibleNavLinks.map((item) => (
                                    <li key={`foot-${item.href}`}>
                                        {/^https?:\/\//i.test(item.href) ? (
                                            <a href={item.href} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                                                {item.label}
                                            </a>
                                        ) : (
                                            <Link href={item.href} className="hover:text-white transition-colors">
                                                {item.label}
                                            </Link>
                                        )}
                                    </li>
                                ))}
                                {!visibleNavLinks.some((item) => item.href === '/audit') && (
                                    <li>
                                        <Link href="/audit" className="hover:text-white transition-colors">
                                            {navCtaLabel}
                                        </Link>
                                    </li>
                                )}
                            </ul>
                        </div>

                        <div className="md:col-span-2 space-y-4">
                            <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-brass">
                                {footerGovernanceHeading}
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
                            <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-brass">
                                {footerContactHeading}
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
                        <p>&copy; {new Date().getFullYear()} {companyName}. {footerCopyrightSuffix}</p>
                        <div className="flex items-center gap-5">
                            {ga4Configured && (
                                <button
                                    type="button"
                                    onClick={() => setShowCookiePrefs(true)}
                                    className="hover:text-white transition-colors cursor-pointer"
                                >
                                    Cookie Preferences
                                </button>
                            )}
                            <Link href="/admin/login" className="hover:text-white transition-colors">
                                Admin Sign In
                            </Link>
                        </div>
                    </div>
                </div>
            </footer>

            <PublicSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

            <BackToTopAndMobileCta
                currentPath={currentPath}
                whatsappLink={whatsappLink}
                ctaLabel={navCtaLabel}
            />

            <CookieConsentBanner
                ga4Configured={ga4Configured}
                forceOpen={showCookiePrefs}
                onClose={() => setShowCookiePrefs(false)}
            />
        </div>
    );
}
