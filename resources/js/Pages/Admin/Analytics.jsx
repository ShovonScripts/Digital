import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Activity,
    BarChart3,
    Briefcase,
    Calendar,
    ExternalLink,
    Globe,
    Inbox,
    Layers,
    ShieldCheck,
    TrendingUp,
    Users,
} from 'lucide-react';
import AdminLayout from './AdminLayout';

const PRESETS = [
    { key: '7d', label: 'Last 7 Days' },
    { key: '30d', label: 'Last 30 Days' },
    { key: '90d', label: 'Last 90 Days' },
    { key: '12m', label: 'Last 12 Months' },
];

function ProvenanceTag({ type = 'collected', label }) {
    const styles = {
        collected: 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]',
        estimated: 'bg-[#FDF7EB] text-[#8F641D] border-[#E8D0A0]',
        external: 'bg-[#F1F3F2] text-[#47505B] border-[#D6DBD8]',
    };
    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] border rounded-[2px] ${
                styles[type] || styles.collected
            }`}
        >
            {label}
        </span>
    );
}

function HorizontalBreakdown({ rows = [], valueKey = 'count', labelKey = 'source', emptyText }) {
    if (!rows.length) {
        return <p className="text-[13.5px] text-[#5B6470] py-6 text-center">{emptyText}</p>;
    }
    const maxVal = Math.max(...rows.map((r) => Number(r[valueKey] || 0)), 1);

    return (
        <div className="space-y-3.5">
            {rows.map((row, idx) => {
                const value = Number(row[valueKey] || 0);
                const widthPct = Math.max(4, Math.round((value / maxVal) * 100));
                return (
                    <div key={`${row[labelKey]}-${idx}`} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-3 text-[13px]">
                            <span className="font-medium text-[#0E1116] truncate">{row[labelKey]}</span>
                            <span className="text-[#47505B] shrink-0 font-mono text-[12px]">
                                {value}
                                {row.share !== undefined ? ` (${row.share}%)` : ''}
                            </span>
                        </div>
                        <div className="h-2 bg-[#ECEEEB] rounded-[1px] overflow-hidden">
                            <div
                                className="h-full bg-[#12352C] transition-all duration-300"
                                style={{ width: `${widthPct}%` }}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export default function Analytics({
    filters = {},
    summary = {},
    statusBreakdown = [],
    leadSources = [],
    popularServices = [],
    popularPortfolio = [],
    topPages = [],
    trafficSources = [],
    monthlyTrends = [],
    externalAnalytics = {},
}) {
    const [from, setFrom] = useState(filters.from || '');
    const [to, setTo] = useState(filters.to || '');

    const selectPreset = (presetKey) => {
        router.get('/admin/analytics', { range: presetKey }, { preserveScroll: true });
    };

    const applyCustomRange = (e) => {
        e.preventDefault();
        if (!from || !to) return;
        router.get('/admin/analytics', { range: 'custom', from, to }, { preserveScroll: true });
    };

    const maxMonthlyLeads = Math.max(...monthlyTrends.map((m) => m.consultations), 1);
    const maxMonthlyViews = Math.max(...monthlyTrends.map((m) => m.page_views), 1);

    return (
        <AdminLayout
            title="Website & Pipeline Analytics"
            subtitle="First-party collected consultation metrics, acquisition sources, portfolio engagement, and external analytics status."
        >
            <Head title="Website Analytics | NDC Admin" />

            {/* Date Range Controls */}
            <div className="bg-white border border-[#E3E6E2] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-1.5">
                    {PRESETS.map((preset) => {
                        const active = filters.range === preset.key;
                        return (
                            <button
                                key={preset.key}
                                type="button"
                                onClick={() => selectPreset(preset.key)}
                                className={`px-3 py-1.5 text-[13px] font-medium rounded-[2px] border cursor-pointer ${
                                    active
                                        ? 'bg-[#0E1116] text-white border-[#0E1116]'
                                        : 'bg-[#F7F8F6] text-[#47505B] border-[#E3E6E2] hover:border-[#0E1116]'
                                }`}
                            >
                                {preset.label}
                            </button>
                        );
                    })}
                </div>

                <form onSubmit={applyCustomRange} className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[12px] text-[#5B6470]">
                        <Calendar className="w-3.5 h-3.5 text-[#C6923A]" />
                        Custom:
                    </span>
                    <input
                        type="date"
                        value={from}
                        onChange={(e) => setFrom(e.target.value)}
                        aria-label="Start date"
                        className="border border-[#D4D9D5] px-2.5 py-1.5 text-[13px] rounded-[2px]"
                    />
                    <span className="text-[12px] text-[#5B6470]">to</span>
                    <input
                        type="date"
                        value={to}
                        onChange={(e) => setTo(e.target.value)}
                        aria-label="End date"
                        className="border border-[#D4D9D5] px-2.5 py-1.5 text-[13px] rounded-[2px]"
                    />
                    <button
                        type="submit"
                        className="ndc-press px-3.5 py-1.5 bg-[#12352C] text-[#F7F8F6] text-[13px] font-semibold rounded-[2px] cursor-pointer"
                    >
                        Apply
                    </button>
                </form>
            </div>

            {/* Data Provenance Notice */}
            <div className="bg-white border border-[#E3E6E2] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-[#47505B]">
                <div className="flex flex-wrap items-center gap-3">
                    <ProvenanceTag type="collected" label="Collected First-Party" />
                    <span>Exact database counts from CRM submissions &amp; non-bot public requests.</span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <ProvenanceTag type="estimated" label="Estimated Metric" />
                    <span>Cookieless daily visitor hashes &amp; visit-to-lead ratios. Zero invented figures.</span>
                </div>
            </div>

            {/* Top KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white border border-[#E3E6E2] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#5B6470]">
                            Consultations
                        </span>
                        <Inbox className="w-4 h-4 text-[#C6923A]" />
                    </div>
                    <p className="font-display text-3xl text-[#0E1116]">{summary.total_consultations ?? 0}</p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[12px] text-[#5B6470]">
                            {summary.qualified_leads ?? 0} qualified · {summary.won_leads ?? 0} won
                        </span>
                        <ProvenanceTag type="collected" label="Collected" />
                    </div>
                </div>

                <div className="bg-white border border-[#E3E6E2] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#5B6470]">
                            Lead Qualification
                        </span>
                        <TrendingUp className="w-4 h-4 text-[#C6923A]" />
                    </div>
                    <p className="font-display text-3xl text-[#0E1116]">
                        {summary.qualification_rate !== null && summary.qualification_rate !== undefined
                            ? `${summary.qualification_rate}%`
                            : '—'}
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[12px] text-[#5B6470]">
                            Win rate: {summary.win_rate !== null && summary.win_rate !== undefined ? `${summary.win_rate}%` : '—'}
                        </span>
                        <ProvenanceTag type="collected" label="Collected" />
                    </div>
                </div>

                <div className="bg-white border border-[#E3E6E2] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#5B6470]">
                            Public Page Views
                        </span>
                        <Activity className="w-4 h-4 text-[#C6923A]" />
                    </div>
                    <p className="font-display text-3xl text-[#0E1116]">{summary.total_page_views ?? 0}</p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[12px] text-[#5B6470]">
                            {summary.audit_page_views ?? 0} audit page views
                        </span>
                        <ProvenanceTag type="collected" label="First-Party" />
                    </div>
                </div>

                <div className="bg-white border border-[#E3E6E2] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#5B6470]">
                            Est. Unique Visitors
                        </span>
                        <Users className="w-4 h-4 text-[#C6923A]" />
                    </div>
                    <p className="font-display text-3xl text-[#0E1116]">
                        {summary.estimated_unique_visitors ?? 0}
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[12px] text-[#5B6470]">
                            Audit conv:{' '}
                            {summary.estimated_visit_to_lead_rate !== null &&
                            summary.estimated_visit_to_lead_rate !== undefined
                                ? `${summary.estimated_visit_to_lead_rate}%`
                                : '—'}
                        </span>
                        <ProvenanceTag type="estimated" label="Estimated" />
                    </div>
                </div>
            </div>

            {/* Monthly Consultation & Traffic Trend Visualization */}
            <div className="bg-white border border-[#E3E6E2] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEEEB] pb-4">
                    <div>
                        <h2 className="font-display text-2xl text-[#0E1116]">Monthly Consultation &amp; Traffic Trends</h2>
                        <p className="text-[13px] text-[#5B6470]">
                            Actual monthly Strategy Audit submissions compared alongside first-party public page views.
                        </p>
                    </div>
                    <div className="flex items-center gap-4 text-[12px]">
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 bg-[#12352C] inline-block rounded-[1px]" />
                            Consultations
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 bg-[#C6923A] inline-block rounded-[1px]" />
                            Page Views
                        </span>
                        <ProvenanceTag type="collected" label="Collected" />
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 pt-2">
                    {monthlyTrends.map((m) => {
                        const leadHeight = m.consultations > 0 ? Math.max(10, Math.round((m.consultations / maxMonthlyLeads) * 100)) : 2;
                        const viewHeight = m.page_views > 0 ? Math.max(10, Math.round((m.page_views / maxMonthlyViews) * 100)) : 2;
                        return (
                            <div key={m.month} className="bg-[#F7F8F6] border border-[#ECEEEB] p-3.5 flex flex-col justify-between gap-3">
                                <div className="h-28 flex items-end justify-center gap-3 px-2 pt-2">
                                    <div className="flex flex-col items-center gap-1 w-8">
                                        <span className="text-[11px] font-mono font-semibold text-[#12352C]">
                                            {m.consultations}
                                        </span>
                                        <div className="w-full h-20 flex items-end">
                                            <div
                                                className="w-full bg-[#12352C] rounded-t-[1px]"
                                                style={{ height: `${leadHeight}%` }}
                                                title={`${m.label}: ${m.consultations} consultations`}
                                            />
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-center gap-1 w-8">
                                        <span className="text-[11px] font-mono font-semibold text-[#8F641D]">
                                            {m.page_views}
                                        </span>
                                        <div className="w-full h-20 flex items-end">
                                            <div
                                                className="w-full bg-[#C6923A] rounded-t-[1px]"
                                                style={{ height: `${viewHeight}%` }}
                                                title={`${m.label}: ${m.page_views} page views`}
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="text-center border-t border-[#E3E6E2] pt-2">
                                    <p className="text-[12px] font-semibold text-[#0E1116]">{m.label}</p>
                                    <p className="text-[11px] text-[#5B6470]">{m.qualified} qualified</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* 2x2 Breakdown Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Lead Sources */}
                <div className="bg-white border border-[#E3E6E2] p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Globe className="w-4 h-4 text-[#C6923A]" />
                            <h2 className="font-display text-xl text-[#0E1116]">Lead Acquisition Sources</h2>
                        </div>
                        <ProvenanceTag type="collected" label="Collected" />
                    </div>
                    <HorizontalBreakdown
                        rows={leadSources}
                        labelKey="source"
                        valueKey="count"
                        emptyText="No consultation submissions recorded in this date range yet."
                    />
                </div>

                {/* Popular Services */}
                <div className="bg-white border border-[#E3E6E2] p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Layers className="w-4 h-4 text-[#C6923A]" />
                            <h2 className="font-display text-xl text-[#0E1116]">Popular Requested Services</h2>
                        </div>
                        <ProvenanceTag type="collected" label="Collected" />
                    </div>
                    <HorizontalBreakdown
                        rows={popularServices}
                        labelKey="service"
                        valueKey="count"
                        emptyText="No service disciplines requested in this date range yet."
                    />
                </div>

                {/* Popular Portfolio Projects */}
                <div className="bg-white border border-[#E3E6E2] p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Briefcase className="w-4 h-4 text-[#C6923A]" />
                            <h2 className="font-display text-xl text-[#0E1116]">Popular Portfolio Projects</h2>
                        </div>
                        <ProvenanceTag type="collected" label="First-Party Views" />
                    </div>
                    {popularPortfolio.length === 0 ? (
                        <p className="text-[13.5px] text-[#5B6470] py-6 text-center">
                            No portfolio case study views recorded in this date range yet.
                        </p>
                    ) : (
                        <div className="divide-y divide-[#ECEEEB]">
                            {popularPortfolio.map((item) => (
                                <div key={item.slug} className="py-3 flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="text-[14px] font-medium text-[#0E1116] truncate">{item.title}</p>
                                        <a
                                            href={`/work/${item.slug}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 text-[12px] text-[#12352C] hover:underline"
                                        >
                                            /work/{item.slug}
                                            <ExternalLink className="w-3 h-3" />
                                        </a>
                                    </div>
                                    <span className="px-2.5 py-1 bg-[#F7F8F6] border border-[#E3E6E2] font-mono text-[12.5px] font-semibold text-[#0E1116] shrink-0">
                                        {item.views} {item.views === 1 ? 'view' : 'views'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Pipeline Stages + Top Pages + External GA4 Status */}
                <div className="bg-white border border-[#E3E6E2] p-6 space-y-6">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <BarChart3 className="w-4 h-4 text-[#C6923A]" />
                                <h2 className="font-display text-xl text-[#0E1116]">Consultation Pipeline Stages</h2>
                            </div>
                            <ProvenanceTag type="collected" label="Collected" />
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                            {statusBreakdown.map((st) => (
                                <div key={st.key} className="bg-[#F7F8F6] border border-[#ECEEEB] p-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6470]">
                                        {st.label}
                                    </p>
                                    <p className="font-display text-2xl text-[#0E1116] mt-0.5">{st.count}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="pt-4 border-t border-[#ECEEEB] space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#47505B]">
                                Traffic Channels (First-Party)
                            </h3>
                            <ProvenanceTag type="collected" label="Collected" />
                        </div>
                        <HorizontalBreakdown
                            rows={trafficSources}
                            labelKey="source"
                            valueKey="views"
                            emptyText="No public traffic sources recorded yet."
                        />
                    </div>

                    <div className="pt-4 border-t border-[#ECEEEB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                            <ShieldCheck className="w-4 h-4 text-[#C6923A] mt-0.5 shrink-0" />
                            <div className="text-[13px]">
                                <p className="font-semibold text-[#0E1116]">
                                    External Analytics (Google Analytics 4):{' '}
                                    {externalAnalytics.ga4_configured ? (
                                        <span className="text-[#12352C]">Configured ({externalAnalytics.ga4_measurement_id})</span>
                                    ) : (
                                        <span className="text-[#5B6470]">Not Configured</span>
                                    )}
                                </p>
                                <p className="text-[12px] text-[#5B6470]">
                                    {externalAnalytics.ga4_configured
                                        ? 'GA4 tag is active on public pages alongside NDC first-party analytics.'
                                        : 'Configure an optional GA4 Measurement ID in Site Settings to stream external web traffic.'}
                                </p>
                            </div>
                        </div>
                        <Link
                            href="/admin/settings"
                            className="text-[12.5px] font-semibold text-[#12352C] hover:underline shrink-0"
                        >
                            Site Settings
                        </Link>
                    </div>
                </div>
            </div>

            {/* Top Public Routes */}
            {topPages.length > 0 && (
                <div className="bg-white border border-[#E3E6E2] p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="font-display text-xl text-[#0E1116]">Top Viewed Public Pages</h2>
                        <ProvenanceTag type="collected" label="First-Party Views" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {topPages.map((pg) => (
                            <div key={pg.path} className="bg-[#F7F8F6] border border-[#ECEEEB] px-4 py-3 flex items-center justify-between gap-2">
                                <span className="font-mono text-[12.5px] text-[#0E1116] truncate">{pg.path}</span>
                                <span className="font-mono text-[12.5px] font-semibold text-[#12352C] shrink-0">
                                    {pg.views}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
