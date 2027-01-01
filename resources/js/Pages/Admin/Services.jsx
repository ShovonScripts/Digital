import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Save, Trash2, X } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { useConfirm } from '../../Components/ConfirmDialog';
import OptimizedImage from '../../Components/OptimizedImage';

function emptyService(nextOrder = 1) {
    const padded = String(nextOrder).padStart(2, '0');
    return {
        slug: '',
        pillar_number: padded,
        title: '',
        short_label: '',
        tagline: '',
        summary: '',
        description: '',
        deliverables_text: '',
        outcomes_text: '',
        image_path: '/images/ndc/work-digital-platform.webp',
        image: null,
        sort_order: nextOrder,
        is_active: true,
    };
}

function ServiceFormFields({ data, setData, errors, staticImages }) {
    return (
        <>
            {Object.keys(errors).length > 0 && (
                <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-3 text-[13px] space-y-1">
                    {Object.values(errors).map((msg, i) => (
                        <p key={i}>{msg}</p>
                    ))}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-2 space-y-1">
                    <label className="text-[12px] font-semibold">Pillar #</label>
                    <input
                        type="text"
                        required
                        value={data.pillar_number}
                        onChange={(e) => setData('pillar_number', e.target.value)}
                        className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px] font-mono"
                    />
                </div>
                <div className="md:col-span-4 space-y-1">
                    <label className="text-[12px] font-semibold">Title *</label>
                    <input
                        type="text"
                        required
                        value={data.title}
                        onChange={(e) => setData('title', e.target.value)}
                        className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                    />
                </div>
                <div className="md:col-span-3 space-y-1">
                    <label className="text-[12px] font-semibold">Short Tab Label</label>
                    <input
                        type="text"
                        placeholder="e.g. Video Suite"
                        value={data.short_label}
                        onChange={(e) => setData('short_label', e.target.value)}
                        className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                    />
                </div>
                <div className="md:col-span-2 space-y-1">
                    <label className="text-[12px] font-semibold">URL Slug</label>
                    <input
                        type="text"
                        placeholder="auto"
                        value={data.slug}
                        onChange={(e) => setData('slug', e.target.value)}
                        className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px] font-mono"
                    />
                </div>
                <div className="md:col-span-1 space-y-1">
                    <label className="text-[12px] font-semibold">Order</label>
                    <input
                        type="number"
                        min={0}
                        required
                        value={data.sort_order}
                        onChange={(e) => setData('sort_order', Number(e.target.value))}
                        className="w-full h-10 px-2 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                    />
                </div>
            </div>

            <div className="space-y-1">
                <label className="text-[12px] font-semibold">Tagline *</label>
                <input
                    type="text"
                    required
                    value={data.tagline}
                    onChange={(e) => setData('tagline', e.target.value)}
                    className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                />
            </div>

            <div className="space-y-1">
                <label className="text-[12px] font-semibold">Executive Summary *</label>
                <textarea
                    rows={2}
                    required
                    value={data.summary}
                    onChange={(e) => setData('summary', e.target.value)}
                    className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                />
            </div>

            <div className="space-y-1">
                <label className="text-[12px] font-semibold">Full Description *</label>
                <textarea
                    rows={3}
                    required
                    value={data.description}
                    onChange={(e) => setData('description', e.target.value)}
                    className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <label className="text-[12px] font-semibold">Deliverables (one per line) *</label>
                    <textarea
                        rows={5}
                        required
                        value={data.deliverables_text}
                        onChange={(e) => setData('deliverables_text', e.target.value)}
                        className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-[12px] font-semibold">Outcomes (one per line) *</label>
                    <textarea
                        rows={5}
                        required
                        value={data.outcomes_text}
                        onChange={(e) => setData('outcomes_text', e.target.value)}
                        className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start pt-2 border-t border-[#ECEEEB]">
                <div className="md:col-span-5 space-y-1.5">
                    <label className="block text-[12px] font-semibold">
                        Pillar Image Upload (auto-optimized WebP, max 4MB)
                    </label>
                    <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => setData('image', e.target.files?.[0] || null)}
                        className="w-full text-[13px]"
                    />
                    {data.image_path && (
                        <div className="pt-2 flex items-center gap-3">
                            <OptimizedImage
                                src={data.image_path}
                                alt={data.title || 'Preview'}
                                width="96"
                                height="64"
                                sizes="96px"
                                pictureClassName="shrink-0"
                                className="w-24 h-16 object-cover border border-[#E3E6E2]"
                            />
                            <span className="text-[11px] text-[#5B6470] truncate">Current: {data.image_path}</span>
                        </div>
                    )}
                </div>

                <div className="md:col-span-7 space-y-1.5">
                    <label className="block text-[12px] font-semibold">
                        Or Pick Built-In Image Asset
                    </label>
                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                        {staticImages.map((assetPath) => {
                            const active = !data.image && data.image_path === assetPath;
                            const label = assetPath.split('/').pop()?.replace('.webp', '') || assetPath;
                            return (
                                <button
                                    key={assetPath}
                                    type="button"
                                    title={label}
                                    aria-pressed={active}
                                    onClick={() =>
                                        setData((prev) => ({
                                            ...prev,
                                            image_path: assetPath,
                                            image: null,
                                        }))
                                    }
                                    className={`border-2 overflow-hidden rounded-[2px] cursor-pointer ${
                                        active ? 'border-[#12352C] ring-1 ring-[#C6923A]' : 'border-[#E3E6E2] hover:border-[#47505B]'
                                    }`}
                                >
                                    <img src={assetPath} alt={label} className="w-full aspect-[3/2] object-cover" />
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </>
    );
}

function buildPayload(formData) {
    return {
        slug: formData.slug,
        pillar_number: formData.pillar_number,
        title: formData.title,
        short_label: formData.short_label,
        tagline: formData.tagline,
        summary: formData.summary,
        description: formData.description,
        deliverables: formData.deliverables_text
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        outcomes: formData.outcomes_text
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        image_path: formData.image_path,
        image: formData.image,
        sort_order: Number(formData.sort_order ?? 0),
        is_active: formData.is_active,
    };
}

function ServiceEditor({ service, staticImages }) {
    const confirm = useConfirm();
    const { data, setData, post, processing, errors, transform } = useForm({
        slug: service.slug || '',
        pillar_number: service.pillar_number || '01',
        title: service.title || '',
        short_label: service.short_label || '',
        tagline: service.tagline || '',
        summary: service.summary || '',
        description: service.description || '',
        deliverables_text: (service.deliverables || []).join('\n'),
        outcomes_text: (service.outcomes || []).join('\n'),
        image_path: service.image_path || '/images/ndc/work-digital-platform.webp',
        image: null,
        sort_order: service.sort_order ?? 1,
        is_active: Boolean(service.is_active),
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        transform(buildPayload);
        post(`/admin/capabilities/${service.id}`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => setData('image', null),
        });
    };

    const handleDelete = async () => {
        if (!(await confirm({ title: 'Delete Capability Pillar', message: `Permanently delete capability pillar "${service.title}"?`, confirmLabel: 'Delete' }))) return;
        router.delete(`/admin/capabilities/${service.id}`, { preserveScroll: true });
    };

    return (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E6E2] pb-3">
                <h2 className="font-display text-2xl text-[#0E1116]">
                    <span className="text-[#C6923A] mr-2">{service.pillar_number}</span>
                    {service.title}
                </h2>
                <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                        <input
                            type="checkbox"
                            checked={data.is_active}
                            onChange={(e) => setData('is_active', e.target.checked)}
                        />
                        Active
                    </label>
                    <button
                        type="button"
                        onClick={handleDelete}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7A231E] hover:underline cursor-pointer"
                    >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                    </button>
                </div>
            </div>

            <ServiceFormFields data={data} setData={setData} errors={errors} staticImages={staticImages} />

            <button
                type="submit"
                disabled={processing}
                className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
            >
                <Save className="w-4 h-4" />
                {processing ? 'Saving...' : 'Save Pillar'}
            </button>
        </form>
    );
}

export default function Services({ services = [], staticImages = [] }) {
    const [showCreate, setShowCreate] = useState(false);
    const nextOrder = services.length > 0 ? Math.max(...services.map((s) => Number(s.sort_order) || 0)) + 1 : 1;
    const createForm = useForm(emptyService(nextOrder));

    const handleCreate = (e) => {
        e.preventDefault();
        createForm.transform(buildPayload);
        createForm.post('/admin/capabilities', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                createForm.setData(emptyService(nextOrder + 1));
                setShowCreate(false);
            },
        });
    };

    return (
        <AdminLayout
            title="Capabilities & Pillars"
            subtitle="Create, edit, reorder, upload images, or remove NDC's in-house disciplines shown on the Homepage, Capabilities, About, and Strategy Audit form."
        >
            <Head title="Capabilities | NDC Admin" />

            <div className="flex justify-end">
                <button
                    type="button"
                    onClick={() => {
                        if (!showCreate) {
                            createForm.setData(emptyService(nextOrder));
                            createForm.clearErrors();
                        }
                        setShowCreate((v) => !v);
                    }}
                    className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821] cursor-pointer"
                >
                    {showCreate ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    {showCreate ? 'Close Form' : 'Add Capability Pillar'}
                </button>
            </div>

            {showCreate && (
                <form onSubmit={handleCreate} className="bg-[#FDFDFC] border-2 border-[#12352C] p-6 md:p-8 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#E3E6E2] pb-3">
                        <h2 className="font-display text-2xl text-[#0E1116]">New Capability Pillar</h2>
                        <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                            <input
                                type="checkbox"
                                checked={createForm.data.is_active}
                                onChange={(e) => createForm.setData('is_active', e.target.checked)}
                            />
                            Active
                        </label>
                    </div>

                    <ServiceFormFields
                        data={createForm.data}
                        setData={createForm.setData}
                        errors={createForm.errors}
                        staticImages={staticImages}
                    />

                    <button
                        type="submit"
                        disabled={createForm.processing}
                        className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        {createForm.processing ? 'Creating...' : 'Create Pillar'}
                    </button>
                </form>
            )}

            <div className="space-y-6">
                {services.map((service) => (
                    <ServiceEditor key={`${service.id}-${service.updated_at || ''}`} service={service} staticImages={staticImages} />
                ))}
            </div>
        </AdminLayout>
    );
}
