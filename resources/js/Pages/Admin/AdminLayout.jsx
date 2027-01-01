import React, { useEffect, useRef, useState } from 'react';
import { Link, useForm, usePage } from '@inertiajs/react';
import {
    Activity,
    Archive,
    Bell,
    Briefcase,
    Building2,
    CheckCircle2,
    ExternalLink,
    FileCheck,
    FileSignature,
    FileText,
    HelpCircle,
    Image as ImageIcon,
    Inbox,
    Layers,
    LayoutDashboard,
    ListChecks,
    LogOut,
    MailCheck,
    Quote,
    Search,
    ServerCog,
    Settings,
    Shield,
    Users,
    BarChart3,
} from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import CommandPalette from '../../Components/Admin/CommandPalette';
import { toast } from '../../lib/toast';

const ALL_INTERNAL = ['super_admin', 'consultant', 'project_manager', 'finance', 'editor'];

const NAV_GROUPS = [
    {
        label: 'Command Desk',
        items: [
            { label: 'Overview', href: '/admin', icon: LayoutDashboard, roles: ALL_INTERNAL },
            { label: 'Analytics', href: '/admin/analytics', icon: BarChart3, roles: ['super_admin', 'consultant'] },
            { label: 'Audit Leads', href: '/admin/leads', icon: Inbox, roles: ['super_admin', 'consultant'] },
        ],
    },
    {
        label: 'Client Operations',
        items: [
            {
                label: 'Clients',
                href: '/admin/clients',
                icon: Building2,
                roles: ['super_admin', 'consultant', 'project_manager', 'finance'],
            },
            {
                label: 'Proposals',
                href: '/admin/proposals',
                icon: FileSignature,
                roles: ['super_admin', 'consultant', 'project_manager', 'finance'],
            },
        ],
    },
    {
        label: 'Growth CMS',
        items: [
            { label: 'Work & Cases', href: '/admin/work', icon: Briefcase, roles: ['super_admin', 'editor'] },
            { label: 'Capabilities', href: '/admin/capabilities', icon: Layers, roles: ['super_admin', 'editor'] },
            { label: 'Insights', href: '/admin/insights', icon: FileText, roles: ['super_admin', 'editor'] },
            { label: 'Media Library', href: '/admin/media', icon: ImageIcon, roles: ['super_admin', 'editor'] },
            { label: 'Newsletter', href: '/admin/newsletter', icon: MailCheck, roles: ['super_admin', 'editor'] },
            { label: 'Testimonials', href: '/admin/testimonials', icon: Quote, roles: ['super_admin', 'editor'] },
            { label: 'FAQs', href: '/admin/faqs', icon: HelpCircle, roles: ['super_admin', 'editor'] },
            { label: 'Pages & Process', href: '/admin/content', icon: FileCheck, roles: ['super_admin', 'editor'] },
        ],
    },
    {
        label: 'Governance',
        items: [
            { label: 'Team', href: '/admin/users', icon: Users, roles: ['super_admin'] },
            { label: 'Site Settings', href: '/admin/settings', icon: Settings, roles: ['super_admin'] },
            { label: 'Audit Activity', href: '/admin/activity', icon: Activity, roles: ['super_admin'] },
            { label: 'Jobs & Delivery', href: '/admin/jobs', icon: ListChecks, roles: ['super_admin'] },
            { label: 'Backups', href: '/admin/backups', icon: Archive, roles: ['super_admin'] },
            { label: 'System Health', href: '/admin/health', icon: ServerCog, roles: ['super_admin'] },
            { label: 'Account', href: '/admin/account', icon: Shield, roles: ALL_INTERNAL },
        ],
    },
];

export default function AdminLayout({ title, subtitle, children }) {
    const { url, props } = usePage();
    const user = props.auth?.user;
    const flash = props.flash || {};
    const { post } = useForm({});
    const [paletteOpen, setPaletteOpen] = useState(false);
    const [bellOpen, setBellOpen] = useState(false);
    const [notif, setNotif] = useState({ total: 0, items: [] });
    const bellRef = useRef(null);
    const lastFlashRef = useRef('');

    useEffect(() => {
        const key = `${url}|${flash.success || ''}|${flash.error || ''}`;
        if (key === lastFlashRef.current) return;
        lastFlashRef.current = key;
        if (flash.success) toast.success(flash.success);
        else if (flash.error) toast.error(flash.error);
    }, [flash.success, flash.error, url]);

    const role = user?.role || 'editor';
    const visibleGroups = NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => item.roles.includes(role)),
    })).filter((group) => group.items.length > 0);

    const flatNavItems = visibleGroups.flatMap((g) => g.items);

    useEffect(() => {
        const onKey = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setPaletteOpen((v) => !v);
            } else if (e.key === 'Escape') {
                setPaletteOpen(false);
                setBellOpen(false);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    useEffect(() => {
        let active = true;
        fetch('/admin/notifications-summary', {
            headers: { Accept: 'application/json' },
            credentials: 'same-origin',
        })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
                if (active && data) {
                    setNotif({ total: Number(data.total || 0), items: Array.isArray(data.items) ? data.items : [] });
                }
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, [url]);

    useEffect(() => {
        if (!bellOpen) return;
        const onClick = (e) => {
            if (bellRef.current && !bellRef.current.contains(e.target)) {
                setBellOpen(false);
            }
        };
        document.addEventListener('mousedown', onClick);
        return () => document.removeEventListener('mousedown', onClick);
    }, [bellOpen]);

    const currentPath = url.split('?')[0];
    const isActive = (href) => {
        if (href === '/admin') return currentPath === '/admin';
        return currentPath === href || currentPath.startsWith(`${href}/`);
    };

    return (
        <div className="min-h-screen flex bg-[#F7F8F6] text-[#0E1116]">
            {/* Sidebar */}
            <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#0E1116] text-[#F7F8F6] border-r border-white/10 shrink-0">
                <div className="p-6 border-b border-white/10">
                    <Link href="/admin">
                        <BrandLogo variant="light" />
                    </Link>
                </div>

                <nav className="flex-1 p-4 space-y-5 overflow-y-auto">
                    {visibleGroups.map((group) => (
                        <div key={group.label} className="space-y-1">
                            <p className="px-3.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7F8A96]">
                                {group.label}
                            </p>
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                const active = isActive(item.href);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={`flex items-center gap-3 px-3.5 py-2 rounded-[2px] text-[13.5px] font-medium transition-colors ${
                                            active
                                                ? 'bg-[#12352C] text-[#F7F8F6]'
                                                : 'text-[#A1AAB5] hover:text-white hover:bg-white/5'
                                        }`}
                                    >
                                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C6923A]' : ''}`} />
                                        <span className="truncate">{item.label}</span>
                                    </Link>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                <div className="p-4 border-t border-white/10 space-y-2">
                    <a
                        href="/"
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#A1AAB5] hover:text-white transition-colors"
                    >
                        <ExternalLink className="w-4 h-4" />
                        View Live Site
                    </a>
                    <div className="px-3.5 py-1.5 space-y-0.5">
                        <p className="text-[12px] text-[#F7F8F6] truncate">{user?.email}</p>
                        <p className="text-[10px] uppercase tracking-[0.1em] text-[#C6923A]">
                            {role.replace(/_/g, ' ')}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => post('/admin/logout')}
                        className="ndc-press w-full flex items-center gap-2.5 px-3.5 py-2 rounded-[2px] text-[13px] font-medium text-[#E5B8B4] hover:bg-white/5 cursor-pointer"
                    >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="lg:hidden bg-[#0E1116] text-[#F7F8F6] px-4 py-3 flex items-center justify-between border-b border-white/10">
                    <Link href="/admin">
                        <BrandLogo variant="light" showSubtitle={false} />
                    </Link>
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setPaletteOpen(true)}
                            aria-label="Quick Search"
                            className="p-1.5 text-[#A1AAB5] hover:text-white"
                        >
                            <Search className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => post('/admin/logout')}
                            className="text-[12px] text-[#E5B8B4] font-medium"
                        >
                            Sign Out
                        </button>
                    </div>
                </header>

                {/* Desktop utility strip: Ctrl+K Quick Search + Notification Bell */}
                <div className="hidden lg:flex items-center justify-between px-10 py-3 bg-white border-b border-[#E3E6E2]">
                    <button
                        type="button"
                        onClick={() => setPaletteOpen(true)}
                        className="inline-flex items-center justify-between gap-4 w-72 h-9 px-3 bg-[#F7F8F6] border border-[#E3E6E2] hover:border-[#12352C] rounded-[2px] text-[13px] text-[#5B6470] cursor-pointer"
                    >
                        <span className="inline-flex items-center gap-2">
                            <Search className="w-3.5 h-3.5" />
                            Quick search...
                        </span>
                        <kbd className="text-[10.5px] font-mono bg-white border border-[#E3E6E2] px-1.5 py-0.5 rounded-[2px]">
                            Ctrl K
                        </kbd>
                    </button>

                    <div className="relative" ref={bellRef}>
                        <button
                            type="button"
                            onClick={() => setBellOpen((v) => !v)}
                            aria-label="Notifications"
                            className="relative inline-flex items-center justify-center w-9 h-9 border border-[#E3E6E2] bg-[#F7F8F6] hover:border-[#12352C] rounded-[2px] cursor-pointer"
                        >
                            <Bell className="w-4 h-4 text-[#0E1116]" />
                            {notif.total > 0 && (
                                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-[#C6923A] text-[#0E1116] text-[10px] font-bold rounded-full flex items-center justify-center">
                                    {notif.total > 99 ? '99+' : notif.total}
                                </span>
                            )}
                        </button>

                        {bellOpen && (
                            <div className="ndc-modal-enter absolute right-0 mt-2 w-80 bg-white border border-[#E3E6E2] shadow-xl rounded-[2px] z-50 overflow-hidden">
                                <div className="px-4 py-2.5 bg-[#F7F8F6] border-b border-[#E3E6E2] flex items-center justify-between">
                                    <span className="text-[12px] font-semibold text-[#0E1116]">Alerts</span>
                                    <span className="text-[11px] text-[#5B6470]">{notif.total} open</span>
                                </div>
                                {notif.items.length === 0 ? (
                                    <p className="p-4 text-[12.5px] text-[#5B6470]">You are all caught up.</p>
                                ) : (
                                    <div className="divide-y divide-[#ECEEEB] max-h-72 overflow-y-auto">
                                        {notif.items.map((item) => (
                                            <Link
                                                key={item.id}
                                                href={item.href}
                                                onClick={() => setBellOpen(false)}
                                                className="block px-4 py-3 hover:bg-[#F7F8F6]"
                                            >
                                                <p className="text-[13px] font-medium text-[#0E1116]">{item.label}</p>
                                                <p className="text-[11.5px] text-[#5B6470] truncate">{item.meta}</p>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <nav className="lg:hidden flex overflow-x-auto bg-[#161B22] text-[#A1AAB5] border-b border-white/10 px-2">
                    {flatNavItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`whitespace-nowrap px-3 py-2.5 text-[12.5px] font-medium border-b-2 ${
                                isActive(item.href)
                                    ? 'border-[#C6923A] text-white'
                                    : 'border-transparent'
                            }`}
                        >
                            {item.label}
                        </Link>
                    ))}
                </nav>

                <main className="flex-1 p-6 md:p-10 max-w-6xl w-full mx-auto space-y-6">
                    {(title || subtitle) && (
                        <div className="border-b border-[#E3E6E2] pb-5">
                            {title && <h1 className="font-display text-3xl text-[#0E1116]">{title}</h1>}
                            {subtitle && <p className="text-[14px] text-[#47505B] mt-1">{subtitle}</p>}
                        </div>
                    )}

                    {flash.success && (
                        <div
                            role="status"
                            className="flex items-center gap-2.5 bg-[#EDF5F1] border border-[#B7D4C6] text-[#12352C] px-4 py-3 text-[14px] font-medium"
                        >
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>{flash.success}</span>
                        </div>
                    )}

                    {flash.error && (
                        <div
                            role="alert"
                            className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-3 text-[14px] font-medium"
                        >
                            {flash.error}
                        </div>
                    )}

                    {children}
                </main>
            </div>

            <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} navItems={flatNavItems} />
        </div>
    );
}
