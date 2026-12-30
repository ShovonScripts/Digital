import React from 'react';
import { Link, useForm, usePage } from '@inertiajs/react';
import {
    LayoutDashboard,
    BarChart3,
    Inbox,
    Building2,
    FileSignature,
    Briefcase,
    Layers,
    HelpCircle,
    Quote,
    FileText,
    FileCheck,
    Settings,
    Shield,
    Activity,
    ServerCog,
    Users,
    ExternalLink,
    LogOut,
    CheckCircle2,
} from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';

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

    const role = user?.role || 'editor';
    const visibleGroups = NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => item.roles.includes(role)),
    })).filter((group) => group.items.length > 0);

    const flatNavItems = visibleGroups.flatMap((g) => g.items);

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
                    <button
                        type="button"
                        onClick={() => post('/admin/logout')}
                        className="text-[12px] text-[#E5B8B4] font-medium"
                    >
                        Sign Out
                    </button>
                </header>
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
        </div>
    );
}
