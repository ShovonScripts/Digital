import React, { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Search, Loader2, Trash2, Save, ExternalLink, Download, RotateCcw, Mail, MessageSquare, Building2, ArrowRight } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { useConfirm } from '../../Components/ConfirmDialog';
import AdminPagination from '../../Components/Admin/AdminPagination';
import OptimisticNotice from '../../Components/OptimisticNotice';
import { ListRowsSkeleton } from '../../Components/Skeletons';
import { ErrorBanner } from '../../Components/AsyncState';
import { useOptimisticList } from '../../hooks/useOptimisticList';
import { useDebouncedSearch } from '../../hooks/useDebouncedSearch';
import { optimisticRequest } from '../../lib/optimisticRequest';
import { LEAD_STATUS_BADGES as STATUS_BADGES } from '../../lib/formatters';

function LeadRow({ lead, statuses, isTrashed, onUpdateLead, onTrashLead, onRestoreLead }) {
    const confirm = useConfirm();
    const [expanded, setExpanded] = useState(false);
    const [draftStatus, setDraftStatus] = useState(lead.status);
    const [draftNotes, setDraftNotes] = useState(lead.consultant_notes || '');

    useEffect(() => {
        setDraftStatus(lead.status);
        setDraftNotes(lead.consultant_notes || '');
    }, [lead.status, lead.consultant_notes]);

    const saveLead = (e) => {
        e.preventDefault();
        onUpdateLead(lead, { status: draftStatus, consultant_notes: draftNotes });
    };

    const handleQuickStatus = (nextStatus) => {
        if (nextStatus === lead.status) return;
        setDraftStatus(nextStatus);
        onUpdateLead(lead, { status: nextStatus, consultant_notes: draftNotes });
    };

    const trashLead = async () => {
        if (await confirm({ title: 'Move Inquiry to Trash', message: `Move inquiry ${lead.reference_code} from ${lead.company_name} to Trash?`, confirmLabel: 'Move to Trash' })) {
            onTrashLead(lead);
        }
    };

    const restoreLead = () => {
        onRestoreLead(lead);
    };

    const convertToClient = async () => {
        if (await confirm({ title: 'Convert Lead to Client', message: `Convert lead ${lead.reference_code} (${lead.company_name}) into a Client CRM organization?`, confirmLabel: 'Convert to Client', tone: 'primary' })) {
            router.post(`/admin/leads/${lead.id}/convert`);
        }
    };

    const cleanPhone = (lead.whatsapp_phone || '').replace(/[^\d]/g, '');
    const waHref = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
              `Hello ${lead.full_name}, this is Nasir Digital Consultancy following up on your Strategy Audit brief (${lead.reference_code}).`
          )}`
        : null;

    return (
        <div className="bg-white border border-[#E3E6E2] divide-y divide-[#E3E6E2]">
            <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-[13px] font-bold text-[#12352C]">
                            {lead.reference_code}
                        </span>
                        {isTrashed ? (
                            <span
                                className={`inline-flex px-2.5 py-0.5 text-[11px] font-semibold border rounded-[2px] ${
                                    STATUS_BADGES[lead.status] || STATUS_BADGES.new
                                }`}
                            >
                                {statuses[lead.status] || lead.status}
                            </span>
                        ) : (
                            <select
                                aria-label={`Status for ${lead.reference_code}`}
                                value={lead.status}
                                onChange={(e) => handleQuickStatus(e.target.value)}
                                className={`px-2 py-0.5 text-[11px] font-semibold border rounded-[2px] cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#12352C] ${
                                    STATUS_BADGES[lead.status] || STATUS_BADGES.new
                                }`}
                            >
                                {Object.entries(statuses).map(([key, label]) => (
                                    <option key={key} value={key} className="bg-white text-[#0E1116]">
                                        {label}
                                    </option>
                                ))}
                            </select>
                        )}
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
                    {isTrashed ? (
                        <button
                            type="button"
                            onClick={restoreLead}
                            className="ndc-press inline-flex items-center gap-1.5 px-4 py-2 bg-[#12352C] text-[#F7F8F6] text-[13px] font-semibold rounded-[2px] cursor-pointer"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Restore Lead
                        </button>
                    ) : (
                        <>
                            {lead.converted_client ? (
                                <Link
                                    href={`/admin/clients/${lead.converted_client.id}`}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#EDF5F1] border border-[#B7D4C6] text-[#12352C] text-[12.5px] font-semibold rounded-[2px] hover:bg-[#12352C] hover:text-white transition-colors"
                                >
                                    <Building2 className="w-3.5 h-3.5" />
                                    {lead.converted_client.client_code}
                                    <ArrowRight className="w-3 h-3" />
                                </Link>
                            ) : (
                                <button
                                    type="button"
                                    onClick={convertToClient}
                                    className="ndc-press inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#12352C] text-[#F7F8F6] hover:bg-[#0D2821] text-[12.5px] font-semibold rounded-[2px] cursor-pointer"
                                >
                                    <Building2 className="w-3.5 h-3.5 text-[#C6923A]" />
                                    Convert to Client
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setExpanded((v) => !v)}
                                className="ndc-press px-4 py-2 border border-[#E3E6E2] bg-[#F7F8F6] hover:border-[#12352C] text-[13px] font-semibold rounded-[2px] cursor-pointer"
                            >
                                {expanded ? 'Hide Details' : 'Review & Update'}
                            </button>
                            <button
                                type="button"
                                onClick={trashLead}
                                aria-label={`Move ${lead.reference_code} to Trash`}
                                className="ndc-press inline-flex items-center justify-center w-9 h-9 border border-[#E3E6E2] text-[#7A231E] hover:bg-[#FDF4F3] rounded-[2px] cursor-pointer"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </>
                    )}
                </div>
            </div>

            {expanded && !isTrashed && (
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

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                            <a
                                href={`mailto:${lead.email}?subject=${encodeURIComponent(`Re: NDC Strategy Audit (${lead.reference_code})`)}`}
                                className="ndc-press inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E3E6E2] hover:border-[#12352C] text-[12px] font-semibold text-[#0E1116] rounded-[2px]"
                            >
                                <Mail className="w-3.5 h-3.5 text-[#12352C]" />
                                Reply via Email
                            </a>
                            {waHref && (
                                <a
                                    href={waHref}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="ndc-press inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E3E6E2] hover:border-[#12352C] text-[12px] font-semibold text-[#0E1116] rounded-[2px]"
                                >
                                    <MessageSquare className="w-3.5 h-3.5 text-[#12352C]" />
                                    WhatsApp Follow-up
                                </a>
                            )}
                            {lead.website_url && (
                                <a
                                    href={lead.website_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#12352C] underline ml-1"
                                >
                                    Visit Website
                                    <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                            )}
                        </div>
                    </div>

                    <form onSubmit={saveLead} className="lg:col-span-5 bg-white border border-[#E3E6E2] p-5 space-y-4">
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold uppercase text-[#47505B]">
                                Pipeline Status
                            </label>
                            <select
                                value={draftStatus}
                                onChange={(e) => setDraftStatus(e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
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
                                value={draftNotes}
                                onChange={(e) => setDraftNotes(e.target.value)}
                                placeholder="Call summary, follow-up date, proposal details..."
                                className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                            />
                        </div>

                        <button
                            type="submit"
                            className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821] cursor-pointer"
                        >
                            <Save className="w-4 h-4" />
                            Save Lead Update
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
}

export default function Leads({ leads = { data: [], links: [], total: 0 }, trashedCount = 0, statuses = {}, filters = {} }) {
    const [status, setStatus] = useState(filters.status || 'all');
    const [localTrashedCount, setLocalTrashedCount] = useState(trashedCount);
    const [notice, setNotice] = useState(null);
    const isTrashed = Boolean(filters.trashed);

    const { search, setSearch, isSearching, searchError, retrySearch, clearSearchError, triggerSearch, triggerFilter } = useDebouncedSearch({
        endpoint: '/admin/leads',
        initialSearch: filters.search || '',
        only: ['leads', 'trashedCount', 'filters'],
        defaults: { status: 'all' },
        delay: 350,
        getParams: (normalizedSearch, overrides = {}) => {
            const nextTrashed = overrides.trashed !== undefined ? overrides.trashed : isTrashed;
            return {
                search: normalizedSearch,
                status: overrides.status !== undefined ? overrides.status : nextTrashed ? 'all' : status,
                ...(nextTrashed ? { trashed: '1' } : {}),
            };
        },
    });

    const serverRows = Array.isArray(leads) ? leads : leads.data || [];
    const { items: rows, patchItem, removeItem } = useOptimisticList(serverRows);
    const total = Array.isArray(leads) ? leads.length : leads.total ?? rows.length;
    const links = Array.isArray(leads) ? [] : leads.links || [];

    useEffect(() => {
        setLocalTrashedCount(trashedCount);
    }, [trashedCount]);

    useEffect(() => {
        setStatus(filters.status || 'all');
    }, [filters.status]);

    const handleUpdateLead = (lead, patch) => {
        setNotice(null);
        patchItem(
            lead.id,
            patch,
            async (optimistic) => {
                const res = await optimisticRequest(`/admin/leads/${lead.id}`, {
                    method: 'PATCH',
                    body: {
                        status: optimistic.status,
                        consultant_notes: optimistic.consultant_notes || null,
                    },
                });
                return {
                    ...res,
                    item: { ...optimistic, ...(res.lead || {}) },
                };
            },
            {
                onSuccess: (res) => setNotice({ type: 'success', message: res.message || `Lead ${lead.reference_code} updated.` }),
                onError: (err) => setNotice({ type: 'error', message: err.message }),
            }
        );
    };

    const handleTrashLead = (lead) => {
        setNotice(null);
        setLocalTrashedCount((c) => c + 1);
        removeItem(
            lead.id,
            () => optimisticRequest(`/admin/leads/${lead.id}`, { method: 'DELETE' }),
            {
                onSuccess: (res) => setNotice({ type: 'success', message: res.message || `Lead ${lead.reference_code} moved to Trash.` }),
                onError: (err) => {
                    setLocalTrashedCount((c) => Math.max(0, c - 1));
                    setNotice({ type: 'error', message: err.message });
                },
            }
        );
    };

    const handleRestoreLead = (lead) => {
        setNotice(null);
        setLocalTrashedCount((c) => Math.max(0, c - 1));
        removeItem(
            lead.id,
            () => optimisticRequest(`/admin/leads/${lead.id}/restore`, { method: 'POST' }),
            {
                onSuccess: (res) => setNotice({ type: 'success', message: res.message || `Lead ${lead.reference_code} restored.` }),
                onError: (err) => {
                    setLocalTrashedCount((c) => c + 1);
                    setNotice({ type: 'error', message: err.message });
                },
            }
        );
    };

    const applyFilter = (nextStatus, nextTrashed = false) => {
        triggerFilter({ status: nextStatus, trashed: Boolean(nextTrashed) });
    };

    const exportHref = `/admin/leads/export?status=${encodeURIComponent(status)}`;

    return (
        <AdminLayout
            title="Strategy Audit Leads"
            subtitle="Review, qualify, export, and annotate incoming consultation briefs from prospective clients."
        >
            <Head title="Audit Leads | NDC Admin" />

            <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            setStatus('all');
                            applyFilter('all', false);
                        }}
                        className={`ndc-press px-3.5 py-2 text-[12px] font-semibold border rounded-[2px] cursor-pointer ${
                            !isTrashed && status === 'all'
                                ? 'bg-[#12352C] text-white border-[#12352C]'
                                : 'bg-white border-[#E3E6E2] text-[#47505B]'
                        }`}
                    >
                        All ({isTrashed ? 'Active' : total})
                    </button>
                    {Object.entries(statuses).map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => {
                                setStatus(key);
                                applyFilter(key, false);
                            }}
                            className={`ndc-press px-3.5 py-2 text-[12px] font-semibold border rounded-[2px] cursor-pointer ${
                                !isTrashed && status === key
                                    ? 'bg-[#12352C] text-white border-[#12352C]'
                                    : 'bg-white border-[#E3E6E2] text-[#47505B]'
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={() => {
                            setStatus('all');
                            applyFilter('all', true);
                        }}
                        className={`ndc-press px-3.5 py-2 text-[12px] font-semibold border rounded-[2px] cursor-pointer ${
                            isTrashed
                                ? 'bg-[#7A231E] text-white border-[#7A231E]'
                                : 'bg-white border-[#E3E6E2] text-[#47505B]'
                        }`}
                    >
                        Trash ({localTrashedCount})
                    </button>
                </div>

                <div className="flex items-center gap-2.5">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            triggerSearch();
                        }}
                        className="relative flex-1 sm:w-60"
                    >
                        {isSearching ? (
                            <Loader2 className="w-4 h-4 text-[#12352C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none animate-spin" />
                        ) : (
                            <Search className="w-4 h-4 text-[#47505B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        )}
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search ref, name, company..."
                            className="w-full h-10 pl-9 pr-3 bg-white border border-[#E3E6E2] rounded-[2px] text-[13px]"
                        />
                    </form>
                    <a
                        href={exportHref}
                        className="ndc-press inline-flex items-center gap-1.5 h-10 px-3.5 bg-white border border-[#E3E6E2] hover:border-[#12352C] text-[12px] font-semibold text-[#0E1116] rounded-[2px] shrink-0"
                    >
                        <Download className="w-3.5 h-3.5" />
                        CSV
                    </a>
                </div>
            </div>

            <OptimisticNotice notice={notice} onDismiss={() => setNotice(null)} />
            <ErrorBanner message={searchError} onRetry={retrySearch} onDismiss={clearSearchError} />

            {isSearching ? (
                <ListRowsSkeleton rows={Math.min(5, Math.max(3, rows.length || 4))} separated label="Loading audit leads..." />
            ) : rows.length === 0 ? (
                <div className="bg-white border border-[#E3E6E2] p-12 text-center text-[14px] text-[#47505B]">
                    {isTrashed
                        ? 'Trash is currently empty.'
                        : 'No Strategy Audit leads match the current filter.'}
                </div>
            ) : (
                <div className="space-y-4">
                    {rows.map((lead) => (
                        <LeadRow
                            key={lead.id}
                            lead={lead}
                            statuses={statuses}
                            isTrashed={isTrashed}
                            onUpdateLead={handleUpdateLead}
                            onTrashLead={handleTrashLead}
                            onRestoreLead={handleRestoreLead}
                        />
                    ))}
                </div>
            )}

            <AdminPagination links={links} className="pt-2" />
        </AdminLayout>
    );
}
