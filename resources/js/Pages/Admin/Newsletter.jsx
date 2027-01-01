import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Download, MailCheck, Search, Trash2 } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { useConfirm } from '../../Components/ConfirmDialog';
import AdminPagination from '../../Components/Admin/AdminPagination';

export default function Newsletter({ subscribers, filters = {}, stats = {} }) {
    const confirm = useConfirm();
    const [search, setSearch] = useState(filters.search || '');
    const items = subscribers?.data || [];

    const applyFilter = (overrides = {}) => {
        router.get(
            '/admin/newsletter',
            {
                status: overrides.status !== undefined ? overrides.status : filters.status || 'all',
                search: overrides.search !== undefined ? overrides.search : search,
            },
            { preserveState: true, replace: true }
        );
    };

    const remove = async (sub) => {
        if (!(await confirm({ title: 'Remove Subscriber', message: `Remove subscriber ${sub.email}?`, confirmLabel: 'Remove' }))) return;
        router.delete(`/admin/newsletter/${sub.id}`, { preserveScroll: true });
    };

    return (
        <AdminLayout
            title="Newsletter Subscribers"
            subtitle="Manage double opt-in executive briefings subscribers and export verified lists as CSV."
        >
            <Head title="Newsletter | NDC Admin" />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                    { label: 'Total', value: stats.total ?? 0 },
                    { label: 'Subscribed', value: stats.subscribed ?? 0 },
                    { label: 'Pending Confirm', value: stats.pending ?? 0 },
                    { label: 'Unsubscribed', value: stats.unsubscribed ?? 0 },
                ].map((c) => (
                    <div key={c.label} className="bg-white border border-[#E3E6E2] p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6470]">{c.label}</p>
                        <p className="font-display text-2xl text-[#0E1116] mt-1">{c.value}</p>
                    </div>
                ))}
            </div>

            <div className="bg-white border border-[#E3E6E2] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                    {['all', 'subscribed', 'pending', 'unsubscribed'].map((st) => (
                        <button
                            key={st}
                            type="button"
                            onClick={() => applyFilter({ status: st })}
                            className={`px-3.5 py-2 text-[12.5px] font-semibold capitalize rounded-[2px] border cursor-pointer ${
                                (filters.status || 'all') === st
                                    ? 'bg-[#12352C] text-white border-[#12352C]'
                                    : 'bg-[#F7F8F6] border-[#E3E6E2] text-[#47505B]'
                            }`}
                        >
                            {st}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilter({ search });
                        }}
                        className="relative"
                    >
                        <Search className="w-4 h-4 text-[#8C96A3] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search email..."
                            className="h-9 pl-9 pr-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                        />
                    </form>
                    <a
                        href={`/admin/newsletter/export?status=${encodeURIComponent(filters.status === 'all' ? 'subscribed' : filters.status || 'subscribed')}`}
                        className="inline-flex items-center gap-1.5 bg-[#0E1116] text-white px-4 py-2 text-[12.5px] font-semibold rounded-[2px]"
                    >
                        <Download className="w-3.5 h-3.5 text-[#C6923A]" />
                        Export CSV
                    </a>
                </div>
            </div>

            {items.length === 0 ? (
                <div className="bg-white border border-[#E3E6E2] p-12 text-center space-y-2">
                    <MailCheck className="w-8 h-8 mx-auto text-[#8C96A3]" />
                    <p className="font-display text-2xl text-[#0E1116]">No subscribers found</p>
                    <p className="text-[13.5px] text-[#5B6470]">Readers who opt in on /insights appear here after submitting their email.</p>
                </div>
            ) : (
                <div className="bg-white border border-[#E3E6E2] overflow-x-auto">
                    <table className="w-full text-[13.5px]">
                        <thead>
                            <tr className="bg-[#F7F8F6] border-b border-[#E3E6E2] text-left text-[11px] uppercase tracking-[0.08em] text-[#5B6470]">
                                <th className="px-5 py-3">Email</th>
                                <th className="px-5 py-3">Status</th>
                                <th className="px-5 py-3">Source</th>
                                <th className="px-5 py-3">Confirmed</th>
                                <th className="px-5 py-3 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECEEEB]">
                            {items.map((sub) => (
                                <tr key={sub.id}>
                                    <td className="px-5 py-3 font-medium text-[#0E1116]">{sub.email}</td>
                                    <td className="px-5 py-3">
                                        <span
                                            className={`px-2 py-0.5 text-[10.5px] font-semibold uppercase rounded-[2px] border ${
                                                sub.status === 'subscribed'
                                                    ? 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]'
                                                    : sub.status === 'pending'
                                                      ? 'bg-[#FFF5E6] text-[#8A5A10] border-[#F0D5A8]'
                                                      : 'bg-[#F1F3F2] text-[#5B6470] border-[#D6DBD8]'
                                            }`}
                                        >
                                            {sub.status}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3 font-mono text-[12px] text-[#5B6470]">{sub.source_path || '—'}</td>
                                    <td className="px-5 py-3 text-[#5B6470]">
                                        {sub.confirmed_at ? new Date(sub.confirmed_at).toLocaleDateString('en-GB') : '—'}
                                    </td>
                                    <td className="px-5 py-3 text-right">
                                        <button
                                            type="button"
                                            onClick={() => remove(sub)}
                                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7A231E] hover:underline cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" /> Remove
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <AdminPagination links={subscribers?.links} meta={subscribers} />
        </AdminLayout>
    );
}
