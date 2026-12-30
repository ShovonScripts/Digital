import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AdminLayout from './AdminLayout';

export default function Activity({ logs = { data: [], links: [] } }) {
    const rows = logs.data || [];
    const links = logs.links || [];

    return (
        <AdminLayout
            title="Audit Activity Log"
            subtitle="Immutable trail of administrator sign-ins, lead status updates, content changes, and governance updates."
        >
            <Head title="Audit Activity | NDC Admin" />

            <div className="bg-white border border-[#E3E6E2] overflow-hidden">
                {rows.length === 0 ? (
                    <div className="p-10 text-center text-[14px] text-[#47505B]">
                        No administrative actions recorded yet.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-[13px]">
                            <thead>
                                <tr className="border-b border-[#E3E6E2] bg-[#F7F8F6] text-[11px] uppercase tracking-[0.06em] text-[#47505B]">
                                    <th className="py-3 px-5 font-semibold">Timestamp</th>
                                    <th className="py-3 px-5 font-semibold">Actor</th>
                                    <th className="py-3 px-5 font-semibold">Action</th>
                                    <th className="py-3 px-5 font-semibold">Target</th>
                                    <th className="py-3 px-5 font-semibold">IP</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E3E6E2]">
                                {rows.map((log) => (
                                    <tr key={log.id} className="hover:bg-[#F7F8F6]">
                                        <td className="py-3 px-5 text-[#47505B] whitespace-nowrap">
                                            {new Date(log.created_at).toLocaleString('en-GB')}
                                        </td>
                                        <td className="py-3 px-5">
                                            <span className="font-medium text-[#0E1116]">
                                                {log.user?.email || 'System'}
                                            </span>
                                        </td>
                                        <td className="py-3 px-5 font-mono text-[12px] text-[#12352C]">
                                            {log.action}
                                        </td>
                                        <td className="py-3 px-5 text-[#47505B]">
                                            {log.auditable_type
                                                ? `${log.auditable_type} #${log.auditable_id ?? ''}`
                                                : '—'}
                                        </td>
                                        <td className="py-3 px-5 font-mono text-[12px] text-[#47505B]">
                                            {log.ip_address || '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {links.length > 3 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {links.map((link, idx) => {
                        const cleanLabel = String(link.label || '')
                            .replace(/&laquo;/g, '«')
                            .replace(/&raquo;/g, '»')
                            .replace(/&amp;/g, '&');
                        return link.url ? (
                            <Link
                                key={idx}
                                href={link.url}
                                preserveScroll
                                className={`px-3 py-1.5 text-[12px] border rounded-[2px] ${
                                    link.active
                                        ? 'bg-[#12352C] text-white border-[#12352C]'
                                        : 'bg-white text-[#47505B] border-[#E3E6E2]'
                                }`}
                            >
                                {cleanLabel}
                            </Link>
                        ) : (
                            <span
                                key={idx}
                                className="px-3 py-1.5 text-[12px] border border-[#E3E6E2] text-[#A1AAB5] bg-[#F7F8F6] rounded-[2px]"
                            >
                                {cleanLabel}
                            </span>
                        );
                    })}
                </div>
            )}
        </AdminLayout>
    );
}
