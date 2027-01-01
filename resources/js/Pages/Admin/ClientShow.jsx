import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Building2, Edit3, Mail, Plus, Save, Trash2, UserCheck, Users } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { useConfirm } from '../../Components/ConfirmDialog';

export default function ClientShow({
    client,
    accountManagers = [],
    statuses = {},
    currencies = ['GBP', 'USD', 'EUR', 'BDT'],
    canEdit = false,
    canDelete = false,
}) {
    const confirm = useConfirm();
    const [showContactForm, setShowContactForm] = useState(false);
    const [editingContactId, setEditingContactId] = useState(null);

    const profileForm = useForm({
        company_name: client.company_name || '',
        legal_name: client.legal_name || '',
        industry: client.industry || '',
        primary_email: client.primary_email || '',
        phone: client.phone || '',
        website_url: client.website_url || '',
        billing_address: client.billing_address || '',
        country_code: client.country_code || 'GB',
        currency: client.currency || 'GBP',
        tax_vat_number: client.tax_vat_number || '',
        status: client.status || 'onboarding',
        account_manager_id: client.account_manager_id ? String(client.account_manager_id) : '',
        internal_notes: client.internal_notes || '',
    });

    const contactForm = useForm({
        full_name: '',
        job_title: '',
        email: '',
        phone: '',
        is_primary: false,
        is_billing_contact: false,
    });

    const saveProfile = (e) => {
        e.preventDefault();
        profileForm.patch(`/admin/clients/${client.id}`, { preserveScroll: true });
    };

    const openAddContact = () => {
        setEditingContactId(null);
        contactForm.reset();
        contactForm.clearErrors();
        setShowContactForm((v) => !v || editingContactId !== null);
    };

    const openEditContact = (contact) => {
        setEditingContactId(contact.id);
        contactForm.clearErrors();
        contactForm.setData({
            full_name: contact.full_name || '',
            job_title: contact.job_title || '',
            email: contact.email || '',
            phone: contact.phone || '',
            is_primary: Boolean(contact.is_primary),
            is_billing_contact: Boolean(contact.is_billing_contact),
        });
        setShowContactForm(true);
    };

    const closeContactForm = () => {
        setShowContactForm(false);
        setEditingContactId(null);
        contactForm.reset();
        contactForm.clearErrors();
    };

    const saveContact = (e) => {
        e.preventDefault();
        if (editingContactId) {
            contactForm.patch(`/admin/clients/${client.id}/contacts/${editingContactId}`, {
                preserveScroll: true,
                onSuccess: () => closeContactForm(),
            });
            return;
        }
        contactForm.post(`/admin/clients/${client.id}/contacts`, {
            preserveScroll: true,
            onSuccess: () => closeContactForm(),
        });
    };

    const removeContact = async (contact) => {
        if (!(await confirm({ title: 'Remove Contact', message: `Remove contact ${contact.full_name} (${contact.email})?`, confirmLabel: 'Remove' }))) return;
        router.delete(`/admin/clients/${client.id}/contacts/${contact.id}`, { preserveScroll: true });
    };

    const archiveClient = async () => {
        if (!(await confirm({ title: 'Archive Client', message: `Archive client ${client.client_code} (${client.company_name})?`, confirmLabel: 'Archive' }))) return;
        router.delete(`/admin/clients/${client.id}`);
    };

    const contacts = client.contacts || [];
    const originLead = client.source_consultation || null;

    return (
        <AdminLayout
            title={`${client.company_name}`}
            subtitle={`${client.client_code} · ${statuses[client.status] || client.status} · Billing Currency: ${client.currency}`}
        >
            <Head title={`${client.company_name} | Client CRM`} />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                    href="/admin/clients"
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#12352C] hover:underline"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Client Directory
                </Link>

                {canDelete && (
                    <button
                        type="button"
                        onClick={archiveClient}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E5B8B4] text-[#7A231E] text-[12.5px] font-semibold rounded-[2px] hover:bg-[#FDF4F3] cursor-pointer"
                    >
                        <Trash2 className="w-3.5 h-3.5" />
                        Archive Client
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Column: Organization Profile */}
                <form onSubmit={saveProfile} className="lg:col-span-7 bg-white border border-[#E3E6E2] p-6 space-y-5">
                    <div className="flex items-center gap-2 border-b border-[#ECEEEB] pb-3">
                        <Building2 className="w-4 h-4 text-[#C6923A]" />
                        <h2 className="font-display text-2xl text-[#0E1116]">Client Organization Profile</h2>
                    </div>

                    {Object.keys(profileForm.errors).length > 0 && (
                        <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-3 text-[13px] space-y-1">
                            {Object.values(profileForm.errors).map((msg, i) => (
                                <p key={i}>{msg}</p>
                            ))}
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Company Name *</label>
                            <input
                                type="text"
                                disabled={!canEdit}
                                value={profileForm.data.company_name}
                                onChange={(e) => profileForm.setData('company_name', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px] disabled:bg-[#F7F8F6]"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Legal Entity Name</label>
                            <input
                                type="text"
                                disabled={!canEdit}
                                value={profileForm.data.legal_name}
                                onChange={(e) => profileForm.setData('legal_name', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px] disabled:bg-[#F7F8F6]"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Primary Email *</label>
                            <input
                                type="email"
                                disabled={!canEdit}
                                value={profileForm.data.primary_email}
                                onChange={(e) => profileForm.setData('primary_email', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px] disabled:bg-[#F7F8F6]"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Phone / WhatsApp</label>
                            <input
                                type="text"
                                disabled={!canEdit}
                                value={profileForm.data.phone}
                                onChange={(e) => profileForm.setData('phone', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px] disabled:bg-[#F7F8F6]"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Status</label>
                            <select
                                disabled={!canEdit}
                                value={profileForm.data.status}
                                onChange={(e) => profileForm.setData('status', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px] bg-white disabled:bg-[#F7F8F6]"
                            >
                                {Object.entries(statuses).map(([k, v]) => (
                                    <option key={k} value={k}>{v}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Account Manager</label>
                            <select
                                disabled={!canEdit}
                                value={profileForm.data.account_manager_id}
                                onChange={(e) => profileForm.setData('account_manager_id', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px] bg-white disabled:bg-[#F7F8F6]"
                            >
                                <option value="">Unassigned</option>
                                {accountManagers.map((m) => (
                                    <option key={m.id} value={m.id}>{m.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Currency</label>
                            <select
                                disabled={!canEdit}
                                value={profileForm.data.currency}
                                onChange={(e) => profileForm.setData('currency', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px] bg-white disabled:bg-[#F7F8F6]"
                            >
                                {currencies.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">VAT / Tax Number</label>
                            <input
                                type="text"
                                disabled={!canEdit}
                                value={profileForm.data.tax_vat_number}
                                onChange={(e) => profileForm.setData('tax_vat_number', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px] disabled:bg-[#F7F8F6]"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Industry</label>
                            <input
                                type="text"
                                disabled={!canEdit}
                                value={profileForm.data.industry}
                                onChange={(e) => profileForm.setData('industry', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px] disabled:bg-[#F7F8F6]"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Website URL</label>
                            <input
                                type="url"
                                disabled={!canEdit}
                                value={profileForm.data.website_url}
                                onChange={(e) => profileForm.setData('website_url', e.target.value)}
                                className="w-full h-10 px-3 border border-[#D4D9D5] text-[14px] rounded-[2px] disabled:bg-[#F7F8F6]"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-[12px] font-semibold text-[#47505B] mb-1">Billing Address</label>
                        <textarea
                            rows={2}
                            disabled={!canEdit}
                            value={profileForm.data.billing_address}
                            onChange={(e) => profileForm.setData('billing_address', e.target.value)}
                            className="w-full p-3 border border-[#D4D9D5] text-[14px] rounded-[2px] disabled:bg-[#F7F8F6]"
                        />
                    </div>

                    <div>
                        <label className="block text-[12px] font-semibold text-[#47505B] mb-1">
                            Internal CRM Notes (Private — Never Visible to Client)
                        </label>
                        <textarea
                            rows={3}
                            disabled={!canEdit}
                            value={profileForm.data.internal_notes}
                            onChange={(e) => profileForm.setData('internal_notes', e.target.value)}
                            className="w-full p-3 border border-[#D4D9D5] text-[14px] rounded-[2px] disabled:bg-[#F7F8F6]"
                        />
                    </div>

                    {canEdit && (
                        <button
                            type="submit"
                            disabled={profileForm.processing}
                            className="ndc-press inline-flex items-center gap-2 px-5 py-2.5 bg-[#12352C] text-white text-[13px] font-semibold rounded-[2px] cursor-pointer disabled:opacity-60"
                        >
                            <Save className="w-4 h-4" />
                            {profileForm.processing ? 'Saving...' : 'Save Organization Profile'}
                        </button>
                    )}
                </form>

                {/* Right Column: Contacts & Lead Provenance */}
                <div className="lg:col-span-5 space-y-6">
                    <div className="bg-white border border-[#E3E6E2] p-6 space-y-4">
                        <div className="flex items-center justify-between gap-2 border-b border-[#ECEEEB] pb-3">
                            <div className="flex items-center gap-2">
                                <Users className="w-4 h-4 text-[#C6923A]" />
                                <h2 className="font-display text-xl text-[#0E1116]">Client Contacts ({contacts.length})</h2>
                            </div>
                            {canEdit && (
                                <button
                                    type="button"
                                    onClick={openAddContact}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#0E1116] text-white text-[12px] font-semibold rounded-[2px] cursor-pointer"
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                    Add Contact
                                </button>
                            )}
                        </div>

                        {showContactForm && canEdit && (
                            <form onSubmit={saveContact} className="bg-[#F7F8F6] border border-[#E3E6E2] p-4 space-y-3">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#12352C]">
                                    {editingContactId ? 'Edit Contact' : 'New Contact'}
                                </p>
                                {Object.keys(contactForm.errors).length > 0 && (
                                    <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-3 py-2 text-[12px] space-y-0.5">
                                        {Object.values(contactForm.errors).map((msg, i) => (
                                            <p key={i}>{msg}</p>
                                        ))}
                                    </div>
                                )}
                                <input
                                    type="text"
                                    required
                                    placeholder="Full Name *"
                                    value={contactForm.data.full_name}
                                    onChange={(e) => contactForm.setData('full_name', e.target.value)}
                                    className="w-full h-9 px-3 bg-white border border-[#D4D9D5] text-[13.5px] rounded-[2px]"
                                />
                                <input
                                    type="text"
                                    placeholder="Job Title (e.g. Operations Director)"
                                    value={contactForm.data.job_title}
                                    onChange={(e) => contactForm.setData('job_title', e.target.value)}
                                    className="w-full h-9 px-3 bg-white border border-[#D4D9D5] text-[13.5px] rounded-[2px]"
                                />
                                <input
                                    type="email"
                                    required
                                    placeholder="Email Address *"
                                    value={contactForm.data.email}
                                    onChange={(e) => contactForm.setData('email', e.target.value)}
                                    className="w-full h-9 px-3 bg-white border border-[#D4D9D5] text-[13.5px] rounded-[2px]"
                                />
                                {contactForm.errors.email && (
                                    <p className="text-xs text-[#7A231E]">{contactForm.errors.email}</p>
                                )}
                                <input
                                    type="text"
                                    placeholder="Phone / WhatsApp"
                                    value={contactForm.data.phone}
                                    onChange={(e) => contactForm.setData('phone', e.target.value)}
                                    className="w-full h-9 px-3 bg-white border border-[#D4D9D5] text-[13.5px] rounded-[2px]"
                                />
                                <div className="flex flex-wrap gap-4 text-[12.5px] text-[#47505B]">
                                    <label className="inline-flex items-center gap-1.5">
                                        <input
                                            type="checkbox"
                                            checked={contactForm.data.is_primary}
                                            onChange={(e) => contactForm.setData('is_primary', e.target.checked)}
                                        />
                                        Primary Contact
                                    </label>
                                    <label className="inline-flex items-center gap-1.5">
                                        <input
                                            type="checkbox"
                                            checked={contactForm.data.is_billing_contact}
                                            onChange={(e) => contactForm.setData('is_billing_contact', e.target.checked)}
                                        />
                                        Billing Contact
                                    </label>
                                </div>
                                <div className="flex justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={closeContactForm}
                                        className="px-3 py-1.5 text-[12px] text-[#5B6470] cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={contactForm.processing}
                                        className="px-3.5 py-1.5 bg-[#12352C] text-white text-[12px] font-semibold rounded-[2px] cursor-pointer"
                                    >
                                        {editingContactId ? 'Update Contact' : 'Save Contact'}
                                    </button>
                                </div>
                            </form>
                        )}

                        {contacts.length === 0 ? (
                            <p className="text-[13.5px] text-[#5B6470] py-4 text-center">No contacts recorded yet.</p>
                        ) : (
                            <div className="divide-y divide-[#ECEEEB]">
                                {contacts.map((c) => (
                                    <div key={c.id} className="py-3 flex items-start justify-between gap-3">
                                        <div className="space-y-0.5 min-w-0">
                                            <p className="text-[14px] font-semibold text-[#0E1116] flex flex-wrap items-center gap-1.5">
                                                <span>{c.full_name}</span>
                                                {c.is_primary && (
                                                    <span className="px-1.5 py-0.5 bg-[#EDF5F1] text-[#12352C] text-[10px] font-semibold uppercase">
                                                        Primary
                                                    </span>
                                                )}
                                                {c.is_billing_contact && (
                                                    <span className="px-1.5 py-0.5 bg-[#FDF7EB] text-[#8F641D] text-[10px] font-semibold uppercase">
                                                        Billing
                                                    </span>
                                                )}
                                            </p>
                                            {c.job_title && <p className="text-[12px] text-[#5B6470]">{c.job_title}</p>}
                                            <p className="text-[12.5px] text-[#47505B] flex items-center gap-1.5 truncate">
                                                <Mail className="w-3 h-3 text-[#C6923A] shrink-0" />
                                                <span className="truncate">{c.email}</span>
                                            </p>
                                            {c.portal_access_enabled && (
                                                <p className="text-[11px] text-[#12352C] inline-flex items-center gap-1 font-medium">
                                                    <UserCheck className="w-3 h-3" />
                                                    Portal Access Active
                                                </p>
                                            )}
                                        </div>
                                        {canEdit && (
                                            <div className="flex items-center gap-1 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditContact(c)}
                                                    aria-label={`Edit ${c.full_name}`}
                                                    className="p-1.5 text-[#8C96A3] hover:text-[#12352C] cursor-pointer"
                                                >
                                                    <Edit3 className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => removeContact(c)}
                                                    aria-label={`Remove ${c.full_name}`}
                                                    className="p-1.5 text-[#8C96A3] hover:text-[#7A231E] cursor-pointer"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {originLead && (
                        <div className="bg-white border border-[#E3E6E2] p-6 space-y-3">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C6923A]">
                                Originating Strategy Audit Lead
                            </p>
                            <p className="font-mono text-[13px] font-bold text-[#12352C]">
                                {originLead.reference_code}
                            </p>
                            <p className="text-[13px] text-[#47505B]">
                                Source: <strong>{originLead.lead_source || 'Direct'}</strong> · Budget: {originLead.budget_tier} · Timeline: {originLead.timeline}
                            </p>
                            <p className="text-[13px] text-[#47505B] bg-[#F7F8F6] border border-[#ECEEEB] p-3 leading-relaxed">
                                {originLead.brief}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
