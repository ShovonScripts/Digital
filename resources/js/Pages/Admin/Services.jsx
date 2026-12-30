import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import { Save } from 'lucide-react';
import AdminLayout from './AdminLayout';

function ServiceEditor({ service }) {
    const { data, setData, patch, processing, errors, transform } = useForm({
        title: service.title || '',
        tagline: service.tagline || '',
        summary: service.summary || '',
        description: service.description || '',
        deliverables_text: (service.deliverables || []).join('\n'),
        outcomes_text: (service.outcomes || []).join('\n'),
        is_active: Boolean(service.is_active),
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        transform((formData) => ({
            title: formData.title,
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
            is_active: formData.is_active,
        }));
        patch(`/admin/capabilities/${service.id}`, { preserveScroll: true });
    };

    return (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E3E6E2] pb-3">
                <h2 className="font-display text-2xl text-[#0E1116]">
                    <span className="text-[#C6923A] mr-2">{service.pillar_number}</span>
                    {service.title}
                </h2>
                <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                    <input
                        type="checkbox"
                        checked={data.is_active}
                        onChange={(e) => setData('is_active', e.target.checked)}
                    />
                    Active
                </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <label className="text-[12px] font-semibold">Title</label>
                    <input
                        type="text"
                        required
                        value={data.title}
                        onChange={(e) => setData('title', e.target.value)}
                        className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                    />
                    {errors.title && <p className="text-xs text-red-700">{errors.title}</p>}
                </div>
                <div className="space-y-1">
                    <label className="text-[12px] font-semibold">Tagline</label>
                    <input
                        type="text"
                        required
                        value={data.tagline}
                        onChange={(e) => setData('tagline', e.target.value)}
                        className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                    />
                    {errors.tagline && <p className="text-xs text-red-700">{errors.tagline}</p>}
                </div>
            </div>

            <div className="space-y-1">
                <label className="text-[12px] font-semibold">Executive Summary</label>
                <textarea
                    rows={2}
                    required
                    value={data.summary}
                    onChange={(e) => setData('summary', e.target.value)}
                    className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                />
                {errors.summary && <p className="text-xs text-red-700">{errors.summary}</p>}
            </div>

            <div className="space-y-1">
                <label className="text-[12px] font-semibold">Full Description</label>
                <textarea
                    rows={3}
                    required
                    value={data.description}
                    onChange={(e) => setData('description', e.target.value)}
                    className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                />
                {errors.description && <p className="text-xs text-red-700">{errors.description}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <label className="text-[12px] font-semibold">Deliverables (one per line)</label>
                    <textarea
                        rows={5}
                        required
                        value={data.deliverables_text}
                        onChange={(e) => setData('deliverables_text', e.target.value)}
                        className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                    />
                    {errors.deliverables && <p className="text-xs text-red-700">{errors.deliverables}</p>}
                </div>
                <div className="space-y-1">
                    <label className="text-[12px] font-semibold">Outcomes (one per line)</label>
                    <textarea
                        rows={5}
                        required
                        value={data.outcomes_text}
                        onChange={(e) => setData('outcomes_text', e.target.value)}
                        className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                    />
                    {errors.outcomes && <p className="text-xs text-red-700">{errors.outcomes}</p>}
                </div>
            </div>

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

export default function Services({ services = [] }) {
    return (
        <AdminLayout
            title="Capabilities & Pillars"
            subtitle="Edit descriptions, deliverables, and outcomes for NDC's five in-house disciplines."
        >
            <Head title="Capabilities | NDC Admin" />
            <div className="space-y-6">
                {services.map((service) => (
                    <ServiceEditor key={service.id} service={service} />
                ))}
            </div>
        </AdminLayout>
    );
}
