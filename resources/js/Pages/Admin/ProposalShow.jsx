import React from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Check, Copy, CreditCard, Download, ExternalLink, Link2, Lock, Plus, Printer, Save, Send, Trash2 } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { useConfirm } from '../../Components/ConfirmDialog';
import RichContent from '../../Components/RichContent';
import { formatMoney } from '../../lib/formatters';

export default function ProposalShow({
    proposal,
    effectiveStatus,
    shareUrl = null,
    statuses = {},
    currencies = ['GBP', 'USD', 'EUR', 'BDT'],
    canEdit = false,
    canSend = false,
    canClone = false,
    canDelete = false,
}) {
    const confirm = useConfirm();
    const [copiedLink, setCopiedLink] = React.useState(false);
    const payForm = useForm({ stripe_payment_url: proposal.stripe_payment_url || '' });
    const form = useForm({
        title: proposal.title || '',
        executive_summary: proposal.executive_summary || '',
        scope_markdown: proposal.scope_markdown || '',
        terms_conditions: proposal.terms_conditions || '',
        currency: proposal.currency || 'GBP',
        discount: String((Number(proposal.discount_minor || 0) / 100).toFixed(2)),
        tax_rate: String(proposal.tax_rate ?? 0),
        valid_until: proposal.valid_until ? String(proposal.valid_until).slice(0, 10) : '',
        items: (proposal.items || []).map((i) => ({
            title: i.title,
            description: i.description || '',
            quantity: String(i.quantity),
            unit_price: String((Number(i.unit_price_minor || 0) / 100).toFixed(2)),
        })),
    });

    const updateItem = (idx, key, value) => {
        form.setData(
            'items',
            form.data.items.map((item, i) => (i === idx ? { ...item, [key]: value } : item))
        );
    };

    const addItem = () => {
        form.setData('items', [...form.data.items, { title: '', description: '', quantity: '1', unit_price: '0' }]);
    };

    const removeItem = (idx) => {
        if (form.data.items.length <= 1) return;
        form.setData('items', form.data.items.filter((_, i) => i !== idx));
    };

    const saveChanges = (e) => {
        e.preventDefault();
        form.patch(`/admin/proposals/${proposal.id}`, { preserveScroll: true });
    };

    const sendProposal = async () => {
        if (!(await confirm({ title: 'Send & Lock Proposal', message: `Lock ${proposal.proposal_number} and mark it Sent to Client? Sent proposals become immutable.`, confirmLabel: 'Lock & Send', tone: 'primary' }))) return;
        router.post(`/admin/proposals/${proposal.id}/send`);
    };

    const cloneVersion = () => {
        router.post(`/admin/proposals/${proposal.id}/clone-version`);
    };

    const deleteProposal = async () => {
        if (!(await confirm({ title: 'Archive Proposal', message: `Archive proposal ${proposal.proposal_number}?`, confirmLabel: 'Archive' }))) return;
        router.delete(`/admin/proposals/${proposal.id}`);
    };

    return (
        <AdminLayout
            title={`${proposal.proposal_number} (v${proposal.version})`}
            subtitle={`${proposal.client?.company_name || ''} · Status: ${statuses[effectiveStatus] || effectiveStatus} · Total: ${formatMoney(proposal.total_minor, proposal.currency)}`}
        >
            <Head title={`${proposal.proposal_number} | NDC Proposals`} />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                    href="/admin/proposals"
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#12352C] hover:underline"
                >
                    <ArrowLeft className="w-4 h-4" />
                    All Proposals
                </Link>

                <div className="flex flex-wrap items-center gap-2">
                    <a
                        href={`/admin/proposals/${proposal.id}/print`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E3E6E2] text-[12.5px] font-semibold text-[#0E1116] hover:border-[#0E1116] rounded-[2px]"
                    >
                        <Printer className="w-3.5 h-3.5" />
                        Print View
                    </a>
                    <a
                        href={`/admin/proposals/${proposal.id}/pdf`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E3E6E2] text-[12.5px] font-semibold text-[#0E1116] hover:border-[#0E1116] rounded-[2px]"
                    >
                        <Download className="w-3.5 h-3.5 text-[#12352C]" />
                        Download PDF
                    </a>
                    {canSend && (
                        <button
                            type="button"
                            onClick={sendProposal}
                            className="ndc-press inline-flex items-center gap-1.5 px-4 py-2 bg-[#12352C] text-white text-[12.5px] font-semibold rounded-[2px] cursor-pointer"
                        >
                            <Send className="w-3.5 h-3.5 text-[#C6923A]" />
                            Lock &amp; Send to Client
                        </button>
                    )}
                    {canClone && (
                        <button
                            type="button"
                            onClick={cloneVersion}
                            className="ndc-press inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0E1116] text-white text-[12.5px] font-semibold rounded-[2px] cursor-pointer"
                        >
                            <Copy className="w-3.5 h-3.5 text-[#C6923A]" />
                            Clone as Version v{proposal.version + 1}
                        </button>
                    )}
                    {canDelete && (
                        <button
                            type="button"
                            onClick={deleteProposal}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E5B8B4] text-[#7A231E] text-[12.5px] font-semibold rounded-[2px] hover:bg-[#FDF4F3] cursor-pointer"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            Archive
                        </button>
                    )}
                </div>
            </div>

            {/* Client Share Link & Payment Link Controls */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white border border-[#E3E6E2] p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#12352C] flex items-center gap-1.5">
                            <Link2 className="w-3.5 h-3.5" />
                            Client Online Review &amp; Acceptance Link
                        </p>
                        {shareUrl && (
                            <span className="text-[10.5px] font-semibold uppercase px-2 py-0.5 bg-[#EDF5F1] text-[#12352C] border border-[#B7D4C6]">
                                Active
                            </span>
                        )}
                    </div>
                    {shareUrl ? (
                        <div className="space-y-2.5">
                            <input
                                type="text"
                                readOnly
                                value={shareUrl}
                                className="w-full h-9 px-3 bg-[#F7F8F6] border border-[#E3E6E2] font-mono text-[12px] rounded-[2px]"
                            />
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={async () => {
                                        try {
                                            await navigator.clipboard.writeText(shareUrl);
                                            setCopiedLink(true);
                                            setTimeout(() => setCopiedLink(false), 2000);
                                        } catch {
                                            // ignore clipboard error
                                        }
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#12352C] text-white text-[12px] font-semibold rounded-[2px] cursor-pointer"
                                >
                                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                    {copiedLink ? 'Copied' : 'Copy Link'}
                                </button>
                                <a
                                    href={shareUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#E3E6E2] text-[12px] font-semibold rounded-[2px]"
                                >
                                    <ExternalLink className="w-3.5 h-3.5" /> Open
                                </a>
                                {(canSend || canClone) && (
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            if (await confirm({ title: 'Revoke Client Link', message: 'Revoke this client link? Previously shared URLs will stop working.', confirmLabel: 'Revoke Link' })) {
                                                router.delete(`/admin/proposals/${proposal.id}/share-link`, { preserveScroll: true });
                                            }
                                        }}
                                        className="px-3 py-1.5 border border-[#E5B8B4] text-[#7A231E] text-[12px] font-semibold rounded-[2px] cursor-pointer"
                                    >
                                        Revoke
                                    </button>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            <p className="text-[12.5px] text-[#5B6470]">Generate a private link so your client can review, download PDF, electronically accept, or request revisions online.</p>
                            {(canSend || canClone) && (
                                <button
                                    type="button"
                                    onClick={() => router.post(`/admin/proposals/${proposal.id}/share-link`, {}, { preserveScroll: true })}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#12352C] text-white text-[12px] font-semibold rounded-[2px] cursor-pointer"
                                >
                                    <Link2 className="w-3.5 h-3.5 text-[#C6923A]" />
                                    Generate Client Link
                                </button>
                            )}
                        </div>
                    )}
                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        payForm.patch(`/admin/proposals/${proposal.id}/payment-link`, { preserveScroll: true });
                    }}
                    className="bg-white border border-[#E3E6E2] p-5 space-y-3"
                >
                    <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#12352C] flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5" />
                        Online Payment Link (Stripe / HTTPS)
                    </p>
                    <input
                        type="url"
                        placeholder="https://buy.stripe.com/..."
                        value={payForm.data.stripe_payment_url}
                        onChange={(e) => payForm.setData('stripe_payment_url', e.target.value)}
                        className="w-full h-9 px-3 border border-[#D4D9D5] text-[13px] rounded-[2px]"
                    />
                    {payForm.errors.stripe_payment_url && (
                        <p className="text-xs text-[#7A231E]">{payForm.errors.stripe_payment_url}</p>
                    )}
                    <button
                        type="submit"
                        disabled={payForm.processing}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0E1116] text-white text-[12px] font-semibold rounded-[2px] cursor-pointer"
                    >
                        <Save className="w-3.5 h-3.5" />
                        {payForm.processing ? 'Saving...' : 'Save Payment Link'}
                    </button>
                </form>
            </div>

            {proposal.client_feedback && (
                <div className="bg-[#F7F8F6] border-l-4 border-[#C6923A] p-4 text-[13.5px]">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8F641D] mb-1">Client Feedback / Acceptance Note</p>
                    <p className="text-[#0E1116] whitespace-pre-line">{proposal.client_feedback}</p>
                </div>
            )}

            {!canEdit && (
                <div className="bg-[#FDF7EB] border border-[#E8D0A0] text-[#8F641D] px-4 py-3 text-[13.5px] flex items-center gap-2.5">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>
                        This proposal snapshot is locked ({statuses[effectiveStatus] || effectiveStatus}). To revise scope or pricing, click <strong>Clone as Version v{proposal.version + 1}</strong>.
                    </span>
                </div>
            )}

            {canEdit ? (
                <form onSubmit={saveChanges} className="bg-white border border-[#E3E6E2] p-6 space-y-5">
                    {Object.keys(form.errors).length > 0 && (
                        <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-3 text-[13px] space-y-1">
                            {Object.values(form.errors).map((msg, i) => (
                                <p key={i}>{msg}</p>
                            ))}
                        </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="md:col-span-2">
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Proposal Title *</label>
                            <input
                                type="text"
                                required
                                value={form.data.title}
                                onChange={(e) => form.setData('title', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px]"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Currency</label>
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
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Commercial Terms</label>
                            <textarea
                                rows={3}
                                value={form.data.terms_conditions}
                                onChange={(e) => form.setData('terms_conditions', e.target.value)}
                                className="w-full p-3 border border-[#D4D9D5] text-[13.5px] rounded-[2px]"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Scope &amp; Deliverables (Markdown)</label>
                        <textarea
                            rows={6}
                            value={form.data.scope_markdown}
                            onChange={(e) => form.setData('scope_markdown', e.target.value)}
                            className="w-full p-3 border border-[#D4D9D5] text-[13.5px] font-mono rounded-[2px]"
                        />
                    </div>

                    <div className="space-y-3 border-t border-[#E3E6E2] pt-4">
                        <div className="flex items-center justify-between">
                            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#12352C]">Line Items</p>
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
                                <input
                                    type="text"
                                    required
                                    value={item.title}
                                    onChange={(e) => updateItem(idx, 'title', e.target.value)}
                                    className="md:col-span-5 h-9 px-3 bg-white border border-[#D4D9D5] text-[13px] rounded-[2px]"
                                />
                                <input
                                    type="text"
                                    value={item.description}
                                    onChange={(e) => updateItem(idx, 'description', e.target.value)}
                                    className="md:col-span-3 h-9 px-3 bg-white border border-[#D4D9D5] text-[13px] rounded-[2px]"
                                />
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    required
                                    value={item.quantity}
                                    onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                                    className="md:col-span-1 h-9 px-2 bg-white border border-[#D4D9D5] text-[13px] rounded-[2px]"
                                />
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    required
                                    value={item.unit_price}
                                    onChange={(e) => updateItem(idx, 'unit_price', e.target.value)}
                                    className="md:col-span-2 h-9 px-2.5 bg-white border border-[#D4D9D5] text-[13px] rounded-[2px]"
                                />
                                <div className="md:col-span-1 flex justify-end">
                                    <button
                                        type="button"
                                        onClick={() => removeItem(idx)}
                                        disabled={form.data.items.length <= 1}
                                        className="p-1.5 text-[#8C96A3] hover:text-[#7A231E] cursor-pointer"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Discount</label>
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
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={form.processing}
                        className="ndc-press inline-flex items-center gap-2 px-5 py-2.5 bg-[#12352C] text-white text-[13px] font-semibold rounded-[2px] cursor-pointer"
                    >
                        <Save className="w-4 h-4" />
                        {form.processing ? 'Saving...' : 'Save Draft Proposal'}
                    </button>
                </form>
            ) : (
                <div className="bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-6">
                    <div>
                        <h2 className="font-display text-2xl text-[#0E1116]">{proposal.title}</h2>
                        {proposal.executive_summary && (
                            <p className="text-[14.5px] text-[#47505B] mt-2 whitespace-pre-line">{proposal.executive_summary}</p>
                        )}
                    </div>

                    {proposal.scope_markdown && (
                        <div className="border-t border-[#ECEEEB] pt-5">
                            <RichContent content={proposal.scope_markdown} />
                        </div>
                    )}

                    <div className="border-t border-[#ECEEEB] pt-5">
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
                                        <td className="py-3">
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

                        <div className="mt-5 ml-auto max-w-xs space-y-1.5 text-[13.5px]">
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
                                    <span className="text-[#5B6470]">Tax ({proposal.tax_rate}%)</span>
                                    <span className="font-mono">{formatMoney(proposal.tax_minor, proposal.currency)}</span>
                                </div>
                            )}
                            <div className="flex justify-between border-t border-[#0E1116] pt-2 font-semibold text-[15px] text-[#12352C]">
                                <span>Total Investment</span>
                                <span className="font-mono">{formatMoney(proposal.total_minor, proposal.currency)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
