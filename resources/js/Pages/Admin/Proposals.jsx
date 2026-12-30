import React, { useMemo, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, FileSignature, Loader2, Plus, Printer, Search, Trash2, X } from 'lucide-react';
import AdminLayout from './AdminLayout';
import AdminPagination from '../../Components/Admin/AdminPagination';
import { ListRowsSkeleton } from '../../Components/Skeletons';
import { EmptyState, ErrorBanner } from '../../Components/AsyncState';
import { useDebouncedSearch } from '../../hooks/useDebouncedSearch';
import { formatMoney } from '../../lib/formatters';

const STATUS_BADGES = {
    draft: 'bg-[#F1F3F2] text-[#47505B] border-[#D6DBD8]',
    sent: 'bg-[#EEF3FB] text-[#1D4E89] border-[#C7D9F2]',
    viewed: 'bg-[#FDF7EB] text-[#8F641D] border-[#E8D0A0]',
    revision_requested: 'bg-[#FFF5E6] text-[#8A5A10] border-[#F0D5A8]',
    accepted: 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]',
    declined: 'bg-[#FDF4F3] text-[#7A231E] border-[#E5B8B4]',
    expired: 'bg-[#ECEEEB] text-[#5B6470] border-[#D4D9D5]',
};

export default function Proposals({
    proposals = { data: [] },
    clients = [],
    statuses = {},
    currencies = ['GBP', 'USD', 'EUR', 'BDT'],
    filters = {},
    stats = {},
    canCreate = false,
}) {
    const [showForm, setShowForm] = useState(false);

    const { search, setSearch, isSearching, searchError, retrySearch, clearSearchError, triggerSearch, triggerFilter } = useDebouncedSearch({
        endpoint: '/admin/proposals',
        initialSearch: filters.search || '',
        only: ['proposals', 'stats', 'filters'],
        defaults: { status: 'all' },
        delay: 350,
        getParams: (normalizedSearch, overrides = {}) => ({
            search: normalizedSearch,
            status: overrides.status !== undefined ? overrides.status : filters.status || 'all',
            client_id: overrides.client_id !== undefined ? overrides.client_id : filters.client_id || '',
        }),
    });

    const form = useForm({
        client_id: clients[0]?.id ? String(clients[0].id) : '',
        title: '',
        executive_summary: '',
        scope_markdown: '',
        terms_conditions: '50% mobilization deposit upon proposal acceptance; remaining 50% upon milestone completion. Standard 14-day settlement terms.',
        currency: clients[0]?.currency || 'GBP',
        discount: '0',
        tax_rate: '0',
        valid_until: '',
        items: [{ title: 'Strategic Discovery & Digital Blueprint', description: '', quantity: '1', unit_price: '2500' }],
    });

    const totals = useMemo(() => {
        const sub = form.data.items.reduce(
            (acc, item) => acc + Math.round((Number(item.quantity) || 0) * Math.round((Number(item.unit_price) || 0) * 100)),
            0
        );
        const disc = Math.min(sub, Math.max(0, Math.round((Number(form.data.discount) || 0) * 100)));
        const taxable = Math.max(0, sub - disc);
        const tax = Math.round(taxable * ((Number(form.data.tax_rate) || 0) / 100));
        return { sub, disc, tax, total: taxable + tax };
    }, [form.data.items, form.data.discount, form.data.tax_rate]);

    const updateItem = (idx, key, value) => {
        const next = form.data.items.map((item, i) => (i === idx ? { ...item, [key]: value } : item));
        form.setData('items', next);
    };

    const addItem = () => {
        form.setData('items', [...form.data.items, { title: '', description: '', quantity: '1', unit_price: '0' }]);
    };

    const removeItem = (idx) => {
        if (form.data.items.length <= 1) return;
        form.setData('items', form.data.items.filter((_, i) => i !== idx));
    };

    const handleClientChange = (clientId) => {
        const matched = clients.find((c) => String(c.id) === String(clientId));
        form.setData({
            ...form.data,
            client_id: clientId,
            currency: matched?.currency || form.data.currency,
        });
    };

    const navigate = (overrides = {}) => {
        triggerFilter(overrides);
    };

    const submitCreate = (e) => {
        e.preventDefault();
        form.post('/admin/proposals', {
            onSuccess: () => setShowForm(false),
        });
    };

    const rows = proposals?.data || [];

    return (
        <AdminLayout
            title="Proposals & Quotations"
            subtitle="Structured commercial proposals with itemized minor-unit pricing, immutable sent snapshots, versioning, and A4 print export."
        >
            <Head title="Proposals & Quotations | NDC Admin" />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { label: 'Total Proposals', value: stats.total ?? 0 },
                    { label: 'Drafts', value: stats.draft ?? 0 },
                    { label: 'Open / Sent', value: stats.open ?? 0 },
                    { label: 'Accepted', value: stats.accepted ?? 0 },
                ].map((card) => (
                    <div key={card.label} className="bg-white border border-[#E3E6E2] p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6470]">{card.label}</p>
                        <p className="font-display text-3xl text-[#0E1116] mt-1">{card.value}</p>
                    </div>
                ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        onClick={() => navigate({ status: 'all' })}
                        className={`px-3 py-1.5 text-[13px] font-medium border rounded-[2px] cursor-pointer ${
                            (filters.status || 'all') === 'all'
                                ? 'bg-[#0E1116] text-white border-[#0E1116]'
                                : 'bg-white text-[#47505B] border-[#E3E6E2]'
                        }`}
                    >
                        All
                    </button>
                    {['draft', 'sent', 'viewed', 'revision_requested', 'accepted', 'declined', 'expired'].map((key) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => navigate({ status: key })}
                            className={`px-3 py-1.5 text-[13px] font-medium border rounded-[2px] cursor-pointer ${
                                filters.status === key
                                    ? 'bg-[#0E1116] text-white border-[#0E1116]'
                                    : 'bg-white text-[#47505B] border-[#E3E6E2]'
                            }`}
                        >
                            {statuses[key] || key}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2.5">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            triggerSearch();
                        }}
                        className="relative"
                    >
                        {isSearching ? (
                            <Loader2 className="w-4 h-4 text-[#12352C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none animate-spin" />
                        ) : (
                            <Search className="w-4 h-4 text-[#8C96A3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        )}
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search number, title, client..."
                            className="h-9 pl-9 pr-3 bg-white border border-[#D4D9D5] text-[13px] rounded-[2px] w-56"
                        />
                    </form>
                    {canCreate && (
                        <button
                            type="button"
                            onClick={() => setShowForm((v) => !v)}
                            disabled={clients.length === 0}
                            className="ndc-press inline-flex items-center gap-1.5 px-4 py-2 bg-[#12352C] text-white text-[13px] font-semibold rounded-[2px] cursor-pointer disabled:opacity-50"
                        >
                            <Plus className="w-4 h-4" />
                            New Proposal
                        </button>
                    )}
                </div>
            </div>

            {showForm && canCreate && (
                <form onSubmit={submitCreate} className="bg-white border border-[#0E1116]/25 p-6 space-y-5">
                    <div className="flex items-center justify-between border-b border-[#E3E6E2] pb-3">
                        <h2 className="font-display text-2xl text-[#0E1116]">Create Commercial Proposal</h2>
                        <button type="button" onClick={() => setShowForm(false)} className="text-[#5B6470] cursor-pointer">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="md:col-span-2">
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Client Organization *</label>
                            <select
                                required
                                value={form.data.client_id}
                                onChange={(e) => handleClientChange(e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px] bg-white"
                            >
                                <option value="">Select client...</option>
                                {clients.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.client_code} — {c.company_name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Currency *</label>
                            <select
                                value={form.data.currency}
                                onChange={(e) => form.setData('currency', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px] bg-white"
                            >
                                {currencies.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Valid Until</label>
                            <input
                                type="date"
                                value={form.data.valid_until}
                                onChange={(e) => form.setData('valid_until', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px]"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Proposal Title *</label>
                        <input
                            type="text"
                            required
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            placeholder="e.g. Integrated Q2 Digital Platform & Video Retainer"
                            className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px]"
                        />
                        {form.errors.title && <p className="text-xs text-[#7A231E] mt-1">{form.errors.title}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Executive Summary</label>
                            <textarea
                                rows={3}
                                value={form.data.executive_summary}
                                onChange={(e) => form.setData('executive_summary', e.target.value)}
                                className="w-full p-3 border border-[#D4D9D5] text-[13.5px] rounded-[2px]"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Scope &amp; Deliverables (Markdown)</label>
                            <textarea
                                rows={3}
                                value={form.data.scope_markdown}
                                onChange={(e) => form.setData('scope_markdown', e.target.value)}
                                className="w-full p-3 border border-[#D4D9D5] text-[13.5px] font-mono rounded-[2px]"
                            />
                        </div>
                    </div>

                    {/* Line Items Builder */}
                    <div className="space-y-3 border-t border-[#E3E6E2] pt-4">
                        <div className="flex items-center justify-between">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#12352C]">
                                Commercial Line Items
                            </p>
                            <button
                                type="button"
                                onClick={addItem}
                                className="inline-flex items-center gap-1 px-3 py-1 bg-[#F7F8F6] border border-[#D4D9D5] text-[12px] font-semibold rounded-[2px] cursor-pointer"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                Add Line Item
                            </button>
                        </div>

                        {form.data.items.map((item, idx) => (
                            <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 bg-[#F7F8F6] border border-[#E3E6E2] p-3">
                                <div className="md:col-span-5">
                                    <input
                                        type="text"
                                        required
                                        placeholder="Deliverable title *"
                                        value={item.title}
                                        onChange={(e) => updateItem(idx, 'title', e.target.value)}
                                        className="w-full h-9 px-3 bg-white border border-[#D4D9D5] text-[13px] rounded-[2px]"
                                    />
                                </div>
                                <div className="md:col-span-3">
                                    <input
                                        type="text"
                                        placeholder="Brief description"
                                        value={item.description}
                                        onChange={(e) => updateItem(idx, 'description', e.target.value)}
                                        className="w-full h-9 px-3 bg-white border border-[#D4D9D5] text-[13px] rounded-[2px]"
                                    />
                                </div>
                                <div className="md:col-span-1">
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        required
                                        value={item.quantity}
                                        onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                                        className="w-full h-9 px-2 bg-white border border-[#D4D9D5] text-[13px] rounded-[2px]"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        required
                                        value={item.unit_price}
                                        onChange={(e) => updateItem(idx, 'unit_price', e.target.value)}
                                        className="w-full h-9 px-2.5 bg-white border border-[#D4D9D5] text-[13px] rounded-[2px]"
                                    />
                                </div>
                                <div className="md:col-span-1 flex items-center justify-end">
                                    <button
                                        type="button"
                                        onClick={() => removeItem(idx)}
                                        disabled={form.data.items.length <= 1}
                                        className="p-1.5 text-[#8C96A3] hover:text-[#7A231E] disabled:opacity-30 cursor-pointer"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                            <div>
                                <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Discount ({form.data.currency})</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={form.data.discount}
                                    onChange={(e) => form.setData('discount', e.target.value)}
                                    className="w-full h-9 px-3 border border-[#D4D9D5] text-[13.5px] rounded-[2px]"
                                />
                            </div>
                            <div>
                                <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Tax / VAT (%)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="50"
                                    value={form.data.tax_rate}
                                    onChange={(e) => form.setData('tax_rate', e.target.value)}
                                    className="w-full h-9 px-3 border border-[#D4D9D5] text-[13.5px] rounded-[2px]"
                                />
                            </div>
                            <div className="bg-[#0E1116] text-[#F7F8F6] px-4 py-2.5 flex flex-col justify-center">
                                <span className="text-[10px] uppercase tracking-[0.12em] text-[#C6923A]">Estimated Total</span>
                                <span className="font-display text-2xl">{formatMoney(totals.total, form.data.currency)}</span>
                            </div>
                        </div>
                    </div>

                    {Object.keys(form.errors).length > 0 && (
                        <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-3 text-[13px] space-y-1">
                            {Object.values(form.errors).map((msg, i) => (
                                <p key={i}>{msg}</p>
                            ))}
                        </div>
                    )}

                    <div className="flex justify-end gap-3 pt-3 border-t border-[#E3E6E2]">
                        <button
                            type="button"
                            onClick={() => setShowForm(false)}
                            className="px-4 py-2 border border-[#D4D9D5] text-[13px] font-semibold text-[#47505B] rounded-[2px] cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="ndc-press px-5 py-2 bg-[#12352C] text-white text-[13px] font-semibold rounded-[2px] cursor-pointer"
                        >
                            {form.processing ? 'Saving...' : 'Create Draft Proposal'}
                        </button>
                    </div>
                </form>
            )}

            <ErrorBanner message={searchError} onRetry={retrySearch} onDismiss={clearSearchError} />

            {isSearching ? (
                <ListRowsSkeleton rows={Math.min(5, Math.max(3, rows.length || 4))} label="Loading proposals..." />
            ) : rows.length === 0 ? (
                <EmptyState
                    icon={FileSignature}
                    title={
                        filters.search || (filters.status && filters.status !== 'all')
                            ? 'No proposals match your current filters'
                            : 'No proposals created yet'
                    }
                    description={
                        filters.search || (filters.status && filters.status !== 'all')
                            ? 'Try adjusting or clearing your search query and status filter.'
                            : clients.length === 0
                              ? 'Register or convert a Client in Client CRM first, then create itemized proposals here.'
                              : 'Click "New Proposal" to draft an executive scope and quotation.'
                    }
                    actionLabel={filters.search || (filters.status && filters.status !== 'all') ? 'Clear filters' : undefined}
                    onAction={
                        filters.search || (filters.status && filters.status !== 'all')
                            ? () => navigate({ search: '', status: 'all' })
                            : undefined
                    }
                />
            ) : (
                <div className="bg-white border border-[#E3E6E2] divide-y divide-[#ECEEEB]">
                    {rows.map((p) => (
                        <div key={p.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-[12.5px] font-bold text-[#12352C]">
                                        {p.proposal_number}
                                    </span>
                                    <span className="text-[11px] text-[#5B6470]">v{p.version}</span>
                                    <span
                                        className={`px-2 py-0.5 text-[11px] font-semibold border rounded-[2px] ${
                                            STATUS_BADGES[p.status] || STATUS_BADGES.draft
                                        }`}
                                    >
                                        {statuses[p.status] || p.status}
                                    </span>
                                    <span className="font-mono text-[13px] font-semibold text-[#0E1116]">
                                        {formatMoney(p.total_minor, p.currency)}
                                    </span>
                                </div>
                                <h3 className="font-display text-xl text-[#0E1116] truncate">{p.title}</h3>
                                <p className="text-[13px] text-[#5B6470]">
                                    Client: <strong>{p.client?.company_name}</strong> ({p.client?.client_code})
                                </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                <a
                                    href={`/admin/proposals/${p.id}/print`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-3 py-2 border border-[#E3E6E2] text-[12.5px] font-medium text-[#0E1116] hover:border-[#0E1116] rounded-[2px]"
                                >
                                    <Printer className="w-3.5 h-3.5" />
                                    Print PDF
                                </a>
                                <Link
                                    href={`/admin/proposals/${p.id}`}
                                    className="ndc-press inline-flex items-center gap-1.5 px-4 py-2 bg-[#0E1116] text-white text-[12.5px] font-semibold rounded-[2px] hover:bg-[#12352C]"
                                >
                                    Open
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <AdminPagination links={proposals?.links || []} className="pt-2" />
        </AdminLayout>
    );
}
