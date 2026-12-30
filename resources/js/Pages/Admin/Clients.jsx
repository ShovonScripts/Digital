import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Archive, ArrowRight, Building2, Loader2, Plus, RotateCcw, Search, Users, X } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { ListRowsSkeleton } from '../../Components/Skeletons';
import { EmptyState, ErrorBanner } from '../../Components/AsyncState';
import { useDebouncedSearch } from '../../hooks/useDebouncedSearch';

const STATUS_BADGES = {
    onboarding: 'bg-[#FDF7EB] text-[#8F641D] border-[#E8D0A0]',
    active: 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]',
    paused: 'bg-[#F1F3F2] text-[#47505B] border-[#D6DBD8]',
    archived: 'bg-[#FDF4F3] text-[#7A231E] border-[#E5B8B4]',
};

export default function Clients({
    clients = { data: [] },
    accountManagers = [],
    statuses = {},
    currencies = ['GBP', 'USD', 'EUR', 'BDT'],
    filters = {},
    stats = {},
    trashedCount = 0,
    canManage = false,
    canDelete = false,
}) {
    const [showForm, setShowForm] = useState(false);

    const { search, setSearch, isSearching, searchError, retrySearch, clearSearchError, triggerSearch, triggerFilter } = useDebouncedSearch({
        endpoint: '/admin/clients',
        initialSearch: filters.search || '',
        only: ['clients', 'stats', 'trashedCount', 'filters'],
        defaults: { status: 'all' },
        delay: 350,
        getParams: (normalizedSearch, overrides = {}) => ({
            search: normalizedSearch,
            status: overrides.status !== undefined ? overrides.status : filters.status || 'all',
            trashed: overrides.trashed !== undefined ? overrides.trashed : filters.trashed ? '1' : '',
        }),
    });

    const form = useForm({
        company_name: '',
        legal_name: '',
        industry: '',
        primary_email: '',
        phone: '',
        website_url: '',
        billing_address: '',
        country_code: 'GB',
        currency: 'GBP',
        tax_vat_number: '',
        status: 'onboarding',
        account_manager_id: accountManagers[0]?.id ? String(accountManagers[0].id) : '',
        internal_notes: '',
        primary_contact_name: '',
        primary_contact_title: '',
    });

    const rows = clients?.data || [];

    const navigate = (overrides = {}) => {
        triggerFilter(overrides);
    };

    const submitCreate = (e) => {
        e.preventDefault();
        form.post('/admin/clients', {
            onSuccess: () => {
                form.reset();
                setShowForm(false);
            },
        });
    };

    const restoreClient = (client) => {
        router.post(`/admin/clients/${client.id}/restore`, {}, { preserveScroll: true });
    };

    return (
        <AdminLayout
            title="Client Management CRM"
            subtitle="Central registry of agency clients, contacts, commercial currency settings, and account ownership."
        >
            <Head title="Client CRM | NDC Admin" />

            {/* KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { label: 'Total Clients', value: stats.total ?? 0 },
                    { label: 'Active Partners', value: stats.active ?? 0 },
                    { label: 'Onboarding', value: stats.onboarding ?? 0 },
                    { label: 'Paused', value: stats.paused ?? 0 },
                ].map((card) => (
                    <div key={card.label} className="bg-white border border-[#E3E6E2] p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6470]">
                            {card.label}
                        </p>
                        <p className="font-display text-3xl text-[#0E1116] mt-1">{card.value}</p>
                    </div>
                ))}
            </div>

            {/* Filter & Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => navigate({ status: 'all', trashed: '' })}
                        className={`px-3 py-1.5 text-[13px] font-medium rounded-[2px] border cursor-pointer ${
                            !filters.trashed && (filters.status || 'all') === 'all'
                                ? 'bg-[#0E1116] text-white border-[#0E1116]'
                                : 'bg-white text-[#47505B] border-[#E3E6E2]'
                        }`}
                    >
                        All ({stats.total ?? 0})
                    </button>
                    {Object.entries(statuses).map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => navigate({ status: key, trashed: '' })}
                            className={`px-3 py-1.5 text-[13px] font-medium rounded-[2px] border cursor-pointer ${
                                !filters.trashed && filters.status === key
                                    ? 'bg-[#0E1116] text-white border-[#0E1116]'
                                    : 'bg-white text-[#47505B] border-[#E3E6E2]'
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                    {canDelete && (
                        <button
                            type="button"
                            onClick={() => navigate({ status: 'all', trashed: '1' })}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium rounded-[2px] border cursor-pointer ${
                                filters.trashed
                                    ? 'bg-[#7A231E] text-white border-[#7A231E]'
                                    : 'bg-white text-[#47505B] border-[#E3E6E2]'
                            }`}
                        >
                            <Archive className="w-3.5 h-3.5" />
                            Archived ({trashedCount})
                        </button>
                    )}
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
                            placeholder="Search code, company, email..."
                            className="h-9 pl-9 pr-3 bg-white border border-[#D4D9D5] text-[13px] rounded-[2px] w-56"
                        />
                    </form>
                    {canManage && (
                        <button
                            type="button"
                            onClick={() => setShowForm((v) => !v)}
                            className="ndc-press inline-flex items-center gap-1.5 px-4 py-2 bg-[#12352C] text-[#F7F8F6] text-[13px] font-semibold rounded-[2px] cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            New Client
                        </button>
                    )}
                </div>
            </div>

            {/* Create Client Form */}
            {showForm && canManage && (
                <form onSubmit={submitCreate} className="bg-white border border-[#0E1116]/25 p-6 space-y-5">
                    <div className="flex items-center justify-between border-b border-[#E3E6E2] pb-3">
                        <h2 className="font-display text-2xl text-[#0E1116]">Register New Client Organization</h2>
                        <button
                            type="button"
                            onClick={() => setShowForm(false)}
                            className="p-1 text-[#5B6470] hover:text-[#0E1116] cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Company Name *</label>
                            <input
                                type="text"
                                required
                                value={form.data.company_name}
                                onChange={(e) => form.setData('company_name', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px]"
                            />
                            {form.errors.company_name && <p className="text-xs text-[#7A231E] mt-1">{form.errors.company_name}</p>}
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Primary Email *</label>
                            <input
                                type="email"
                                required
                                value={form.data.primary_email}
                                onChange={(e) => form.setData('primary_email', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px]"
                            />
                            {form.errors.primary_email && <p className="text-xs text-[#7A231E] mt-1">{form.errors.primary_email}</p>}
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Industry</label>
                            <input
                                type="text"
                                value={form.data.industry}
                                onChange={(e) => form.setData('industry', e.target.value)}
                                placeholder="e.g. UK Commercial Services"
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px]"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Primary Contact Name</label>
                            <input
                                type="text"
                                value={form.data.primary_contact_name}
                                onChange={(e) => form.setData('primary_contact_name', e.target.value)}
                                placeholder="Auto-adds primary contact"
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px]"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Primary Contact Title</label>
                            <input
                                type="text"
                                value={form.data.primary_contact_title}
                                onChange={(e) => form.setData('primary_contact_title', e.target.value)}
                                placeholder="e.g. Managing Director"
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px]"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Phone / WhatsApp</label>
                            <input
                                type="text"
                                value={form.data.phone}
                                onChange={(e) => form.setData('phone', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px]"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Website URL</label>
                            <input
                                type="url"
                                value={form.data.website_url}
                                onChange={(e) => form.setData('website_url', e.target.value)}
                                placeholder="https://..."
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px]"
                            />
                            {form.errors.website_url && <p className="text-xs text-[#7A231E] mt-1">{form.errors.website_url}</p>}
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Billing Currency</label>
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
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Account Manager</label>
                            <select
                                value={form.data.account_manager_id}
                                onChange={(e) => form.setData('account_manager_id', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px] bg-white"
                            >
                                {accountManagers.map((m) => (
                                    <option key={m.id} value={m.id}>{m.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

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
                            className="ndc-press px-5 py-2 bg-[#12352C] text-white text-[13px] font-semibold rounded-[2px] cursor-pointer disabled:opacity-60"
                        >
                            {form.processing ? 'Creating...' : 'Create Client'}
                        </button>
                    </div>
                </form>
            )}

            <ErrorBanner message={searchError} onRetry={retrySearch} onDismiss={clearSearchError} />

            {/* Client Directory */}
            {isSearching ? (
                <ListRowsSkeleton rows={Math.min(5, Math.max(3, rows.length || 4))} label="Loading client organizations..." />
            ) : rows.length === 0 ? (
                <EmptyState
                    icon={Building2}
                    title={
                        filters.search || (filters.status && filters.status !== 'all')
                            ? 'No clients match your current filters'
                            : filters.trashed
                              ? 'No archived clients'
                              : 'No client organizations yet'
                    }
                    description={
                        filters.search || (filters.status && filters.status !== 'all')
                            ? 'Try adjusting or clearing your search query and status filter.'
                            : filters.trashed
                              ? 'Soft-deleted client accounts appear here for Super Admin restoration.'
                              : 'Create a client directly above or convert an inbound Strategy Audit lead from Audit Leads without duplicating records.'
                    }
                    actionLabel={filters.search || (filters.status && filters.status !== 'all') ? 'Clear filters' : undefined}
                    onAction={
                        filters.search || (filters.status && filters.status !== 'all')
                            ? () => navigate({ search: '', status: 'all', trashed: '' })
                            : undefined
                    }
                />
            ) : (
                <div className="bg-white border border-[#E3E6E2] divide-y divide-[#ECEEEB]">
                    {rows.map((client) => (
                        <div key={client.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-[12.5px] font-bold text-[#12352C]">
                                        {client.client_code}
                                    </span>
                                    <span
                                        className={`px-2 py-0.5 text-[11px] font-semibold border rounded-[2px] ${
                                            STATUS_BADGES[client.status] || STATUS_BADGES.onboarding
                                        }`}
                                    >
                                        {statuses[client.status] || client.status}
                                    </span>
                                    <span className="text-[12px] text-[#5B6470]">{client.currency}</span>
                                </div>
                                <h3 className="font-display text-xl text-[#0E1116] truncate">
                                    {client.company_name}
                                </h3>
                                <p className="text-[13px] text-[#5B6470] flex flex-wrap items-center gap-2">
                                    <span>{client.primary_email}</span>
                                    {client.industry && <span>· {client.industry}</span>}
                                    <span className="inline-flex items-center gap-1">
                                        · <Users className="w-3.5 h-3.5" /> {client.contacts_count ?? 0} contacts
                                    </span>
                                    {client.account_manager && (
                                        <span>· Lead: {client.account_manager.name}</span>
                                    )}
                                </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                {filters.trashed ? (
                                    <button
                                        type="button"
                                        onClick={() => restoreClient(client)}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#12352C] text-white text-[12.5px] font-semibold rounded-[2px] cursor-pointer"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        Restore
                                    </button>
                                ) : (
                                    <Link
                                        href={`/admin/clients/${client.id}`}
                                        className="ndc-press inline-flex items-center gap-1.5 px-4 py-2 bg-[#0E1116] text-white text-[12.5px] font-semibold rounded-[2px] hover:bg-[#12352C]"
                                    >
                                        Open Workspace
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </Link>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {clients?.last_page > 1 && (
                <div className="flex items-center justify-between pt-2">
                    <p className="text-[13px] text-[#5B6470]">
                        Page {clients.current_page} of {clients.last_page} ({clients.total} total)
                    </p>
                    <div className="flex gap-2">
                        {clients.prev_page_url && (
                            <Link href={clients.prev_page_url} className="px-3.5 py-1.5 bg-white border border-[#E3E6E2] text-[13px]">
                                Previous
                            </Link>
                        )}
                        {clients.next_page_url && (
                            <Link href={clients.next_page_url} className="px-3.5 py-1.5 bg-white border border-[#E3E6E2] text-[13px]">
                                Next
                            </Link>
                        )}
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
