import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Search, Trash2, Save, ExternalLink } from 'lucide-react';
import AdminLayout from './AdminLayout';

const STATUS_BADGES = {
    new: 'bg-[#FFF5E6] text-[#8A5A10] border-[#F0D5A8]',
    contacted: 'bg-[#EEF3FB] text-[#1D4E89] border-[#C7D9F2]',
    qualified: 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]',
    proposal_sent: 'bg-[#F1F5F9] text-[#0E1116] border-[#CBD5E1]',
    won: 'bg-[#12352C] text-[#F7F8F6] border-[#12352C]',
    archived: 'bg-[#ECEEEB] text-[#47505B] border-[#D3D7D2]',
};

function LeadRow({ lead, statuses }) {
    const [expanded, setExpanded] = useState(false);
    const { data, setData, patch, processing } = useForm({
        status: lead.status,
        consultant_notes: lead.consultant_notes || '',
    });

    const saveLead = (e) => {
        e.preventDefault();
        patch(`/admin/leads/${lead.id}`, { preserveScroll: true });
    };

    const deleteLead = () => {
        if (window.confirm(`Delete inquiry ${lead.reference_code} from ${lead.company_name}?`)) {
            router.delete(`/admin/leads/${lead.id}`, { preserveScroll: true });
        }
    };

    return (
        <div className="bg-white border border-[#E3E6E2] divide-y divide-[#E3E6E2]">
            <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-[13px] font-bold text-[#12352C]">
                            {lead.reference_code}
                        </span>
                        <span
                            className={`inline-flex px-2.5 py-0.5 text-[11px] font-semibold border rounded-[2px] ${
                                STATUS_BADGES[lead.status] || STATUS_BADGES.new
                            }`}
                        >
                            {statuses[lead.status] || lead.status}
                        </span>
                        <span className="text-[12px] text-[#47505B]">
                            {new Date(lead.created_at).toLocaleString('en-GB')}
                        </span>
                    </div>
                    <h3 className="font-display text-xl text-[#0E1116]">
                        {lead.full_name} — <span className="text-[#47505B]">{lead.company_name}</span>
                    </h3>
                    <p className="text-[13px] text-[#47505B]">
                        {lead.email}
                        {lead.whatsapp_phone ? ` · ${lead.whatsapp_phone}` : ''}
                        {' · '}
                        Preferred: <span className="capitalize">{lead.preferred_channel}</span>
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                        type="button"
                        onClick={() => setExpanded((v) => !v)}
                        className="px-4 py-2 border border-[#E3E6E2] bg-[#F7F8F6] hover:border-[#12352C] text-[13px] font-semibold rounded-[3px] cursor-pointer"
                    >
                        {expanded ? 'Hide Details' : 'Review & Update'}
                    </button>
                    <button
                        type="button"
                        onClick={deleteLead}
                        aria-label={`Delete ${lead.reference_code}`}
                        className="inline-flex items-center justify-center w-9 h-9 border border-[#E3E6E2] text-[#7A231E] hover:bg-[#FDF4F3] rounded-[3px] cursor-pointer"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {expanded && (
                <div className="p-5 bg-[#F7F8F6] grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 space-y-4 text-[14px]">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                                <p className="text-[11px] font-semibold uppercase text-[#47505B]">Stage</p>
                                <p className="text-[#0E1116] font-medium mt-0.5">{lead.business_stage}</p>
                            </div>
                            <div>
                                <p className="text-[11px] font-semibold uppercase text-[#47505B]">Budget</p>
                                <p className="text-[#0E1116] font-medium mt-0.5">{lead.budget_tier}</p>
                            </div>
                            <div>
                                <p className="text-[11px] font-semibold uppercase text-[#47505B]">Timeline</p>
                                <p className="text-[#0E1116] font-medium mt-0.5">{lead.timeline}</p>
                            </div>
                        </div>

                        <div>
                            <p className="text-[11px] font-semibold uppercase text-[#47505B] mb-1.5">
                                Requested Disciplines
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {(lead.selected_disciplines || []).map((d) => (
                                    <span
                                        key={d}
                                        className="px-2.5 py-1 bg-white border border-[#E3E6E2] text-[12px] font-medium"
                                    >
                                        {d}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div>
                            <p className="text-[11px] font-semibold uppercase text-[#47505B] mb-1">
                                Executive Brief
                            </p>
                            <p className="bg-white border border-[#E3E6E2] p-4 text-[#0E1116] leading-relaxed whitespace-pre-line">
                                {lead.brief}
                            </p>
                        </div>

                        {lead.website_url && (
                            <a
                                href={lead.website_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#12352C] underline"
                            >
                                Visit Website ({lead.website_url})
                                <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                        )}
                    </div>

                    <form onSubmit={saveLead} className="lg:col-span-5 bg-white border border-[#E3E6E2] p-5 space-y-4">
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold uppercase text-[#47505B]">
                                Pipeline Status
                            </label>
                            <select
                                value={data.status}
                                onChange={(e) => setData('status', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[3px] text-[14px]"
                            >
                                {Object.entries(statuses).map(([key, label]) => (
                                    <option key={key} value={key}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold uppercase text-[#47505B]">
                                Internal Consultant Notes
                            </label>
                            <textarea
                                rows={4}
                                value={data.consultant_notes}
                                onChange={(e) => setData('consultant_notes', e.target.value)}
                                placeholder="Call summary, follow-up date, proposal details..."
                                className="w-full p-3 border border-[#E3E6E2] rounded-[3px] text-[14px]"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[3px] text-[13px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                        >
                            <Save className="w-4 h-4" />
                            {processing ? 'Saving...' : 'Save Lead Update'}
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
}

export default function Leads({ leads = [], statuses = {}, filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || 'all');

    const applyFilter = (nextStatus, nextSearch) => {
        router.get(
            '/admin/leads',
            { status: nextStatus, search: nextSearch },
            { preserveState: true, replace: true }
        );
    };

    return (
        <AdminLayout
            title="Strategy Audit Leads"
            subtitle="Review, qualify, and annotate incoming consultation briefs from prospective clients."
        >
            <Head title="Audit Leads | NDC Admin" />

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            setStatus('all');
                            applyFilter('all', search);
                        }}
                        className={`px-3.5 py-2 text-[12px] font-semibold border rounded-[3px] cursor-pointer ${
                            status === 'all'
                                ? 'bg-[#12352C] text-white border-[#12352C]'
                                : 'bg-white border-[#E3E6E2] text-[#47505B]'
                        }`}
                    >
                        All ({leads.length})
                    </button>
                    {Object.entries(statuses).map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => {
                                setStatus(key);
                                applyFilter(key, search);
                            }}
                            className={`px-3.5 py-2 text-[12px] font-semibold border rounded-[3px] cursor-pointer ${
                                status === key
                                    ? 'bg-[#12352C] text-white border-[#12352C]'
                                    : 'bg-white border-[#E3E6E2] text-[#47505B]'
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        applyFilter(status, search);
                    }}
                    className="relative w-full sm:w-64"
                >
                    <Search className="w-4 h-4 text-[#47505B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search ref, name, company..."
                        className="w-full h-10 pl-9 pr-3 bg-white border border-[#E3E6E2] rounded-[3px] text-[13px]"
                    />
                </form>
            </div>

            {leads.length === 0 ? (
                <div className="bg-white border border-[#E3E6E2] p-12 text-center text-[14px] text-[#47505B]">
                    No Strategy Audit leads match the current filter.
                </div>
            ) : (
                <div className="space-y-4">
                    {leads.map((lead) => (
                        <LeadRow key={lead.id} lead={lead} statuses={statuses} />
                    ))}
                </div>
            )}
        </AdminLayout>
    );
}
