import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Trash2, Edit3, X } from 'lucide-react';
import AdminLayout from './AdminLayout';

const EMPTY_FORM = {
    title: '',
    slug: '',
    client_sector: '',
    category: 'consultancy',
    disciplines_text: 'Strategic Consultancy, Web Engineering',
    summary: '',
    challenge: '',
    diagnosis: '',
    execution: '',
    thumbnail_path: '/images/ndc/hero-boardroom.jpg',
    thumbnail: null,
    video_url: '',
    is_featured: false,
    is_published: true,
    sort_order: 10,
};

export default function CaseStudies({ caseStudies = [] }) {
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);

    const { data, setData, post, processing, errors, reset, transform } = useForm(EMPTY_FORM);

    const openCreate = () => {
        setEditingId(null);
        reset();
        setShowForm(true);
    };

    const openEdit = (item) => {
        setEditingId(item.id);
        setData({
            title: item.title || '',
            slug: item.slug || '',
            client_sector: item.client_sector || '',
            category: item.category || 'consultancy',
            disciplines_text: (item.disciplines || []).join(', '),
            summary: item.summary || '',
            challenge: item.challenge || '',
            diagnosis: item.diagnosis || '',
            execution: item.execution || '',
            thumbnail_path: item.thumbnail_path || '/images/ndc/hero-boardroom.jpg',
            thumbnail: null,
            video_url: item.video_url || '',
            is_featured: Boolean(item.is_featured),
            is_published: Boolean(item.is_published),
            sort_order: item.sort_order ?? 10,
        });
        setShowForm(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        transform((formData) => ({
            ...formData,
            disciplines: formData.disciplines_text
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
        }));

        const target = editingId ? `/admin/work/${editingId}` : '/admin/work';
        post(target, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setShowForm(false);
                setEditingId(null);
                reset();
            },
        });
    };

    const handleDelete = (item) => {
        if (window.confirm(`Remove "${item.title}"?`)) {
            router.delete(`/admin/work/${item.id}`, { preserveScroll: true });
        }
    };

    return (
        <AdminLayout
            title="Work & Case Blueprints"
            subtitle="Publish client work, showcase videos (YouTube/Vimeo links), and upload optimized thumbnails."
        >
            <Head title="Work & Case Studies | NDC Admin" />

            <div className="flex justify-end">
                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[3px] text-[13px] font-semibold hover:bg-[#0D2821] cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    Add Case Blueprint
                </button>
            </div>

            {showForm && (
                <form
                    onSubmit={handleSubmit}
                    className="bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-5"
                >
                    <div className="flex items-center justify-between border-b border-[#E3E6E2] pb-4">
                        <h2 className="font-display text-2xl text-[#0E1116]">
                            {editingId ? 'Edit Case Blueprint' : 'New Case Blueprint'}
                        </h2>
                        <button
                            type="button"
                            onClick={() => setShowForm(false)}
                            className="text-[#47505B] hover:text-[#0E1116] cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Title *</label>
                            <input
                                type="text"
                                required
                                value={data.title}
                                onChange={(e) => setData('title', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[3px] text-[14px]"
                            />
                            {errors.title && <p className="text-xs text-red-700">{errors.title}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Client Sector / Label *</label>
                            <input
                                type="text"
                                required
                                value={data.client_sector}
                                onChange={(e) => setData('client_sector', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[3px] text-[14px]"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Category</label>
                            <select
                                value={data.category}
                                onChange={(e) => setData('category', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[3px] text-[14px]"
                            >
                                <option value="consultancy">Consultancy</option>
                                <option value="video">Video</option>
                                <option value="graphics">Brand / Graphics</option>
                                <option value="development">Web / App Dev</option>
                                <option value="marketing">Marketing</option>
                            </select>
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">
                                Disciplines (comma-separated)
                            </label>
                            <input
                                type="text"
                                required
                                value={data.disciplines_text}
                                onChange={(e) => setData('disciplines_text', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[3px] text-[14px]"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-[12px] font-semibold text-[#0E1116]">Summary *</label>
                        <textarea
                            rows={2}
                            required
                            value={data.summary}
                            onChange={(e) => setData('summary', e.target.value)}
                            className="w-full p-3 border border-[#E3E6E2] rounded-[3px] text-[14px]"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Challenge *</label>
                            <textarea
                                rows={4}
                                required
                                value={data.challenge}
                                onChange={(e) => setData('challenge', e.target.value)}
                                className="w-full p-3 border border-[#E3E6E2] rounded-[3px] text-[13px]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Diagnosis *</label>
                            <textarea
                                rows={4}
                                required
                                value={data.diagnosis}
                                onChange={(e) => setData('diagnosis', e.target.value)}
                                className="w-full p-3 border border-[#E3E6E2] rounded-[3px] text-[13px]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Execution *</label>
                            <textarea
                                rows={4}
                                required
                                value={data.execution}
                                onChange={(e) => setData('execution', e.target.value)}
                                className="w-full p-3 border border-[#E3E6E2] rounded-[3px] text-[13px]"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">
                                Upload Thumbnail (max 4MB)
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => setData('thumbnail', e.target.files?.[0] || null)}
                                className="w-full text-[13px]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">
                                Video URL (YouTube / Vimeo / CDN MP4)
                            </label>
                            <input
                                type="text"
                                placeholder="https://www.youtube.com/watch?v=..."
                                value={data.video_url}
                                onChange={(e) => setData('video_url', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[3px] text-[13px]"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-6 pt-2">
                        <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.is_featured}
                                onChange={(e) => setData('is_featured', e.target.checked)}
                            />
                            Feature on Homepage
                        </label>
                        <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.is_published}
                                onChange={(e) => setData('is_published', e.target.checked)}
                            />
                            Published
                        </label>
                        <div className="flex items-center gap-2 text-[13px]">
                            <label>Order:</label>
                            <input
                                type="number"
                                min={0}
                                value={data.sort_order}
                                onChange={(e) => setData('sort_order', Number(e.target.value))}
                                className="w-20 h-9 px-2 border border-[#E3E6E2] rounded-[3px]"
                            />
                        </div>
                    </div>

                    <div className="pt-3 flex gap-3">
                        <button
                            type="submit"
                            disabled={processing}
                            className="bg-[#12352C] text-[#F7F8F6] px-6 py-2.5 rounded-[3px] text-[13px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                        >
                            {processing ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Blueprint'}
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowForm(false)}
                            className="border border-[#E3E6E2] px-5 py-2.5 rounded-[3px] text-[13px] cursor-pointer"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {caseStudies.map((item) => (
                    <div key={item.id} className="bg-white border border-[#E3E6E2] p-5 flex gap-4">
                        <img
                            src={item.thumbnail_path || '/images/ndc/hero-boardroom.jpg'}
                            alt={item.title}
                            className="w-24 h-24 object-cover border border-[#E3E6E2] shrink-0"
                        />
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase text-[#12352C]">
                                    <span>{item.category}</span>
                                    {item.is_featured && <span className="text-[#C6923A]">· Featured</span>}
                                    {!item.is_published && <span className="text-red-700">· Draft</span>}
                                </div>
                                <h3 className="font-display text-lg text-[#0E1116] truncate">{item.title}</h3>
                                <p className="text-[12px] text-[#47505B] truncate">{item.client_sector}</p>
                            </div>
                            <div className="flex items-center gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => openEdit(item)}
                                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#12352C] hover:underline cursor-pointer"
                                >
                                    <Edit3 className="w-3.5 h-3.5" /> Edit
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(item)}
                                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7A231E] hover:underline cursor-pointer"
                                >
                                    <Trash2 className="w-3.5 h-3.5" /> Delete
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </AdminLayout>
    );
}
