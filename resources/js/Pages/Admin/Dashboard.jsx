import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import AdminLayout from './AdminLayout';

const STATUS_BADGES = {
    new: 'bg-[#FFF5E6] text-[#8A5A10] border-[#F0D5A8]',
    contacted: 'bg-[#EEF3FB] text-[#1D4E89] border-[#C7D9F2]',
    qualified: 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]',
    proposal_sent: 'bg-[#F1F5F9] text-[#0E1116] border-[#CBD5E1]',
    won: 'bg-[#12352C] text-[#F7F8F6] border-[#12352C]',
    archived: 'bg-[#ECEEEB] text-[#47505B] border-[#D3D7D2]',
};

export default function Dashboard({ metrics = {}, recentLeads = [], canViewLeads = true, statuses = {} }) {
    const leadCards = canViewLeads
        ? [
              { label: 'Total Audit Leads', value: metrics.total_leads ?? 0, href: '/admin/leads' },
              { label: 'New Inquiries', value: metrics.new_leads ?? 0, href: '/admin/leads?status=new' },
              { label: 'Qualified / Proposals', value: metrics.qualified_leads ?? 0, href: '/admin/leads?status=qualified' },
          ]
        : [];

    const contentCards = [
        { label: 'Published Blueprints', value: metrics.published_work ?? 0, href: '/admin/work' },
        { label: 'Active Capabilities', value: metrics.active_services ?? 0, href: '/admin/capabilities' },
        { label: 'Published FAQs', value: metrics.published_faqs ?? 0, href: '/admin/faqs' },
    ];

    const cards = [...leadCards, ...contentCards];

    return (
        <AdminLayout title="Executive Overview" subtitle="Live snapshot of incoming Strategy Audit requests and published site content.">
            <Head title="Dashboard | NDC Admin" />

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {cards.map((card) => (
                    <Link
                        key={card.label}
                        href={card.href}
                        className="bg-white border border-[#E3E6E2] p-6 hover:border-[#12352C] transition-colors space-y-2"
                    >
                        <p className="text-[12px] font-medium text-[#47505B] uppercase tracking-[0.06em]">
                            {card.label}
                        </p>
                        <p className="font-display text-4xl text-[#0E1116]">{card.value}</p>
                    </Link>
                ))}
            </div>

            {canViewLeads && (
                <div className="bg-white border border-[#E3E6E2] overflow-hidden">
                    <div className="px-6 py-4 border-b border-[#E3E6E2] flex items-center justify-between">
                        <h2 className="font-display text-2xl text-[#0E1116]">Recent Strategy Audit Leads</h2>
                        <Link
                            href="/admin/leads"
                            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#12352C] hover:underline"
                        >
                            Manage all leads
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>

                    {recentLeads.length === 0 ? (
                        <div className="p-10 text-center text-[14px] text-[#47505B]">
                            No Strategy Audit inquiries yet. New submissions from <span className="font-mono">/audit</span> will appear here automatically.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-[14px]">
                                <thead>
                                    <tr className="border-b border-[#E3E6E2] bg-[#F7F8F6] text-[12px] uppercase tracking-[0.06em] text-[#47505B]">
                                        <th className="py-3 px-6 font-semibold">Reference</th>
                                        <th className="py-3 px-6 font-semibold">Executive / Company</th>
                                        <th className="py-3 px-6 font-semibold">Budget Range</th>
                                        <th className="py-3 px-6 font-semibold">Status</th>
                                        <th className="py-3 px-6 font-semibold">Submitted</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E3E6E2]">
                                    {recentLeads.map((lead) => (
                                        <tr key={lead.id} className="hover:bg-[#F7F8F6]">
                                            <td className="py-3.5 px-6 font-mono text-[13px] font-semibold text-[#12352C]">
                                                {lead.reference_code}
                                            </td>
                                            <td className="py-3.5 px-6">
                                                <p className="font-semibold text-[#0E1116]">{lead.full_name}</p>
                                                <p className="text-[12px] text-[#47505B]">{lead.company_name}</p>
                                            </td>
                                            <td className="py-3.5 px-6 text-[#47505B]">{lead.budget_tier}</td>
                                            <td className="py-3.5 px-6">
                                                <span
                                                    className={`inline-flex px-2.5 py-1 text-[11px] font-semibold border rounded-[2px] ${
                                                        STATUS_BADGES[lead.status] || STATUS_BADGES.new
                                                    }`}
                                                >
                                                    {statuses[lead.status] || lead.status}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-6 text-[13px] text-[#47505B]">
                                                {new Date(lead.created_at).toLocaleDateString('en-GB')}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </AdminLayout>
    );
}
