import React from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, CreditCard, Download, MessageSquareWarning, ShieldCheck } from 'lucide-react';
import BrandLogo from '../Components/BrandLogo';
import RichContent from '../Components/RichContent';
import { formatMoney } from '../lib/formatters';

export default function ProposalClientView({ token, proposal, statuses = {} }) {
    const { props } = usePage();
    const site = props.site || {};
    const flash = props.flash || {};

    const form = useForm({
        decision: 'accepted',
        accepted_by_name: '',
        confirm_terms: false,
        client_feedback: '',
    });

    const submit = (e) => {
        e.preventDefault();
        form.post(`/p/${encodeURIComponent(token)}/respond`, { preserveScroll: true });
    };

    const companyName = site.company_name || 'NASIR DIGITAL CONSULTANCY LIMITED';
    const companyNumber = site.company_number || '15349586';

    return (
        <div className="min-h-screen bg-[#F7F8F6] text-[#0E1116]">
            <Head title={`${proposal.proposal_number} — Proposal Review`} />

            <header className="bg-obsidian text-[#F7F8F6] border-b border-white/10">
                <div className="ndc-container py-5 flex flex-wrap items-center justify-between gap-4">
                    <BrandLogo variant="light" />
                    <div className="flex items-center gap-3">
                        <a
                            href={`/p/${encodeURIComponent(token)}/pdf`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 border border-white/25 text-[12.5px] font-semibold rounded-[2px] hover:bg-white/10"
                        >
                            <Download className="w-3.5 h-3.5 text-brass" />
                            Download PDF
                        </a>
                        {proposal.stripe_payment_url && (
                            <a
                                href={proposal.stripe_payment_url}
                                target="_blank"
                                rel="noreferrer noopener"
                                className="inline-flex items-center gap-1.5 px-4 py-2 bg-brass text-obsidian text-[12.5px] font-semibold rounded-[2px] hover:bg-brass-soft"
                            >
                                <CreditCard className="w-3.5 h-3.5" />
                                Pay Online
                            </a>
                        )}
                    </div>
                </div>
            </header>

            <main className="ndc-container max-w-4xl py-10 md:py-14 space-y-8">
                {flash.success && (
                    <div role="status" className="bg-[#EDF5F1] border border-[#B7D4C6] text-[#12352C] px-5 py-4 text-[14px] font-medium flex items-center gap-2.5">
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        <span>{flash.success}</span>
                    </div>
                )}
                {flash.error && (
                    <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-5 py-4 text-[14px] font-medium">
                        {flash.error}
                    </div>
                )}

                <article className="bg-white border border-[#E3E6E2] p-6 sm:p-10 space-y-8">
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#0E1116]">
                        <div className="space-y-2">
                            <span className="inline-block px-2.5 py-1 bg-[#EDF5F1] border border-[#B7D4C6] text-[#12352C] text-[11px] font-semibold uppercase tracking-[0.08em]">
                                {statuses[proposal.effective_status] || proposal.effective_status}
                            </span>
                            <h1 className="font-display text-3xl sm:text-4xl text-[#0E1116]">{proposal.title}</h1>
                            <p className="text-[13px] text-[#5B6470]">
                                {proposal.proposal_number} · Version {proposal.version}
                                {proposal.valid_until ? ` · Valid until ${proposal.valid_until}` : ''}
                            </p>
                        </div>
                        <div className="text-left sm:text-right">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5B6470]">Total Investment</p>
                            <p className="font-display text-3xl text-forest mt-1">{formatMoney(proposal.total_minor, proposal.currency)}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-[#F7F8F6] border border-[#E3E6E2] p-5 text-[13.5px]">
                        <div>
                            <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#5B6470]">Prepared For</p>
                            <p className="font-semibold text-[#0E1116] mt-1">{proposal.client?.company_name}</p>
                            {proposal.client?.legal_name && <p className="text-[#5B6470]">{proposal.client.legal_name}</p>}
                            <p className="text-[#5B6470]">{proposal.client?.primary_email}</p>
                        </div>
                        <div>
                            <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#5B6470]">Prepared By</p>
                            <p className="font-semibold text-[#0E1116] mt-1">{companyName}</p>
                            <p className="text-[#5B6470]">UK Company No. {companyNumber}</p>
                            <p className="text-[#5B6470]">{site.contact_email || 'info@ndc-agency.co.uk'}</p>
                        </div>
                    </div>

                    {proposal.executive_summary && (
                        <section className="space-y-2">
                            <h2 className="font-display text-2xl text-[#0E1116]">Executive Summary</h2>
                            <p className="text-[15px] leading-relaxed text-[#47505B] whitespace-pre-line">{proposal.executive_summary}</p>
                        </section>
                    )}

                    {proposal.scope_markdown && (
                        <section className="space-y-2 pt-4 border-t border-[#ECEEEB]">
                            <h2 className="font-display text-2xl text-[#0E1116]">Scope of Work &amp; Deliverables</h2>
                            <RichContent content={proposal.scope_markdown} />
                        </section>
                    )}

                    <section className="pt-4 border-t border-[#ECEEEB] space-y-4">
                        <h2 className="font-display text-2xl text-[#0E1116]">Commercial Breakdown</h2>
                        <div className="overflow-x-auto">
                            <table className="w-full text-[13.5px]">
                                <thead>
                                    <tr className="border-b border-[#0E1116] text-left text-[11px] uppercase tracking-[0.08em] text-[#5B6470]">
                                        <th className="py-2.5">Deliverable</th>
                                        <th className="py-2.5 text-right">Qty</th>
                                        <th className="py-2.5 text-right">Unit Price</th>
                                        <th className="py-2.5 text-right">Total</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#ECEEEB]">
                                    {(proposal.items || []).map((item) => (
                                        <tr key={item.id}>
                                            <td className="py-3 pr-3">
                                                <p className="font-semibold text-[#0E1116]">{item.title}</p>
                                                {item.description && <p className="text-[12.5px] text-[#5B6470]">{item.description}</p>}
                                            </td>
                                            <td className="py-3 text-right font-mono">{item.quantity}</td>
                                            <td className="py-3 text-right font-mono">{formatMoney(item.unit_price_minor, proposal.currency)}</td>
                                            <td className="py-3 text-right font-mono font-semibold">{formatMoney(item.line_total_minor, proposal.currency)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="ml-auto max-w-xs space-y-1.5 text-[13.5px] pt-2">
                            <div className="flex justify-between">
                                <span className="text-[#5B6470]">Subtotal</span>
                                <span className="font-mono">{formatMoney(proposal.subtotal_minor, proposal.currency)}</span>
                            </div>
                            {proposal.discount_minor > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-[#5B6470]">Discount</span>
                                    <span className="font-mono">-{formatMoney(proposal.discount_minor, proposal.currency)}</span>
                                </div>
                            )}
                            {proposal.tax_rate > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-[#5B6470]">Tax / VAT ({proposal.tax_rate}%)</span>
                                    <span className="font-mono">{formatMoney(proposal.tax_minor, proposal.currency)}</span>
                                </div>
                            )}
                            <div className="flex justify-between border-t-2 border-[#0E1116] pt-2 text-[16px] font-bold text-forest">
                                <span>Total</span>
                                <span className="font-mono">{formatMoney(proposal.total_minor, proposal.currency)}</span>
                            </div>
                        </div>
                    </section>

                    {proposal.terms_conditions && (
                        <section className="pt-4 border-t border-[#ECEEEB] space-y-2">
                            <h2 className="font-display text-2xl text-[#0E1116]">Terms &amp; Conditions</h2>
                            <p className="text-[13px] leading-relaxed text-[#5B6470] whitespace-pre-line">{proposal.terms_conditions}</p>
                        </section>
                    )}

                    {/* Acceptance status or response form */}
                    {proposal.status === 'accepted' ? (
                        <div className="bg-[#EDF5F1] border border-[#B7D4C6] p-6 space-y-2">
                            <p className="flex items-center gap-2 text-[14px] font-semibold text-[#12352C]">
                                <ShieldCheck className="w-5 h-5" />
                                Proposal Accepted
                            </p>
                            <p className="text-[13.5px] text-[#2F4F3F]">
                                Electronically accepted by <strong>{proposal.accepted_by_name}</strong>
                                {proposal.accepted_at ? ` on ${new Date(proposal.accepted_at).toLocaleString('en-GB')}` : ''}.
                            </p>
                            {proposal.stripe_payment_url && (
                                <a
                                    href={proposal.stripe_payment_url}
                                    target="_blank"
                                    rel="noreferrer noopener"
                                    className="inline-flex items-center gap-2 mt-2 px-5 py-2.5 bg-forest text-white text-[13px] font-semibold rounded-[2px]"
                                >
                                    <CreditCard className="w-4 h-4 text-brass" />
                                    Proceed to Online Payment
                                </a>
                            )}
                        </div>
                    ) : proposal.can_respond ? (
                        <form onSubmit={submit} className="pt-6 border-t border-[#0E1116] space-y-5">
                            <div>
                                <h2 className="font-display text-2xl text-[#0E1116]">Your Decision</h2>
                                <p className="text-[13.5px] text-[#5B6470]">Accept electronically to lock this engagement or request revisions below.</p>
                            </div>

                            {Object.keys(form.errors).length > 0 && (
                                <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-3 text-[13px] space-y-1">
                                    {Object.values(form.errors).map((msg, i) => (
                                        <p key={i}>{msg}</p>
                                    ))}
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => form.setData('decision', 'accepted')}
                                    className={`px-4 py-3 border rounded-[2px] text-[13.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                                        form.data.decision === 'accepted'
                                            ? 'bg-forest text-white border-forest'
                                            : 'bg-[#F7F8F6] text-[#0E1116] border-[#E3E6E2]'
                                    }`}
                                >
                                    <CheckCircle2 className="w-4 h-4" />
                                    Approve &amp; Accept
                                </button>
                                <button
                                    type="button"
                                    onClick={() => form.setData('decision', 'revision_requested')}
                                    className={`px-4 py-3 border rounded-[2px] text-[13.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                                        form.data.decision === 'revision_requested'
                                            ? 'bg-obsidian text-white border-obsidian'
                                            : 'bg-[#F7F8F6] text-[#0E1116] border-[#E3E6E2]'
                                    }`}
                                >
                                    <MessageSquareWarning className="w-4 h-4" />
                                    Request Revision
                                </button>
                            </div>

                            {form.data.decision === 'accepted' ? (
                                <div className="space-y-4">
                                    <div>
                                        <label htmlFor="accepted_by_name" className="block text-[12px] font-semibold text-[#0E1116] mb-1">
                                            Full Name (Electronic Signature) *
                                        </label>
                                        <input
                                            id="accepted_by_name"
                                            type="text"
                                            required
                                            value={form.data.accepted_by_name}
                                            onChange={(e) => form.setData('accepted_by_name', e.target.value)}
                                            placeholder="Jane Smith, Director"
                                            className="w-full h-11 px-3.5 border border-[#D4D9D5] rounded-[2px] text-[14px]"
                                        />
                                    </div>
                                    <label className="flex items-start gap-2.5 text-[13px] text-[#47505B] cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={form.data.confirm_terms}
                                            onChange={(e) => form.setData('confirm_terms', e.target.checked)}
                                            className="mt-0.5 w-4 h-4 accent-[#12352C]"
                                        />
                                        <span>I am authorized to accept this commercial proposal and agree to the outlined scope and terms.</span>
                                    </label>
                                </div>
                            ) : (
                                <div>
                                    <label htmlFor="client_feedback" className="block text-[12px] font-semibold text-[#0E1116] mb-1">
                                        Requested Changes / Notes *
                                    </label>
                                    <textarea
                                        id="client_feedback"
                                        rows={4}
                                        required
                                        value={form.data.client_feedback}
                                        onChange={(e) => form.setData('client_feedback', e.target.value)}
                                        placeholder="Describe any scope, timeline, or pricing adjustments you'd like to discuss..."
                                        className="w-full p-3.5 border border-[#D4D9D5] rounded-[2px] text-[14px]"
                                    />
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={form.processing}
                                className="ndc-press px-7 py-3 bg-forest text-white text-[14px] font-semibold rounded-[2px] hover:bg-forest-deep disabled:opacity-60 cursor-pointer"
                            >
                                {form.processing
                                    ? 'Submitting...'
                                    : form.data.decision === 'accepted'
                                      ? 'Confirm Proposal Acceptance'
                                      : 'Submit Revision Request'}
                            </button>
                        </form>
                    ) : null}
                </article>
            </main>
        </div>
    );
}
