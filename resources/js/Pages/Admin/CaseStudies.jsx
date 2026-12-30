import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Trash2, Edit3, X, RotateCcw, Images, ArrowUp, ArrowDown, Save, Upload } from 'lucide-react';
import AdminLayout from './AdminLayout';

const EMPTY_FORM = {
    title: '',
    slug: '',
    client_sector: '',
    client_name: '',
    client_website: '',
    category: 'consultancy',
    disciplines_text: 'Strategic Consultancy, Web Engineering',
    technologies_text: 'Laravel, React, Tailwind CSS',
    summary: '',
    challenge: '',
    diagnosis: '',
    execution: '',
    results: '',
    metrics: [{ label: '', value: '' }],
    thumbnail_path: '/images/ndc/work-brand-system.webp',
    thumbnail: null,
    video_url: '',
    seo_title: '',
    seo_description: '',
    is_featured: false,
    is_published: true,
    sort_order: 10,
};

function GalleryManagerModal({ caseStudy, onClose }) {
    const [items, setItems] = useState(
        (caseStudy.images || []).map((img, i) => ({
            id: img.id,
            image_path: img.image_path,
            alt_text: img.alt_text || '',
            caption: img.caption || '',
            sort_order: img.sort_order ?? i + 1,
        }))
    );
    const [uploading, setUploading] = useState(false);
    const [savingOrder, setSavingOrder] = useState(false);

    const handleUpload = (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        setUploading(true);
        router.post(
            `/admin/work/${caseStudy.id}/images`,
            { images: files },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => onClose(),
                onFinish: () => setUploading(false),
            }
        );
    };

    const moveItem = (index, delta) => {
        const target = index + delta;
        if (target < 0 || target >= items.length) return;
        const copy = [...items];
        const [moved] = copy.splice(index, 1);
        copy.splice(target, 0, moved);
        setItems(copy.map((item, idx) => ({ ...item, sort_order: idx + 1 })));
    };

    const updateAlt = (index, value) => {
        setItems((prev) => prev.map((it, idx) => (idx === index ? { ...it, alt_text: value } : it)));
    };

    const saveOrder = () => {
        if (!items.length) return;
        setSavingOrder(true);
        router.patch(
            `/admin/work/${caseStudy.id}/images/reorder`,
            { items },
            {
                preserveScroll: true,
                onSuccess: () => onClose(),
                onFinish: () => setSavingOrder(false),
            }
        );
    };

    const deleteImage = (img) => {
        if (!window.confirm('Remove this gallery image permanently?')) return;
        router.delete(`/admin/work/${caseStudy.id}/images/${img.id}`, {
            preserveScroll: true,
            onSuccess: () => setItems((prev) => prev.filter((it) => it.id !== img.id)),
        });
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={`Manage gallery for ${caseStudy.title}`}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0E1116]/75 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <div
                className="ndc-modal-enter w-full max-w-3xl max-h-[88vh] overflow-y-auto bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-[#E3E6E2] pb-4">
                    <div>
                        <h2 className="font-display text-2xl text-[#0E1116]">Project Gallery</h2>
                        <p className="text-[13px] text-[#47505B]">{caseStudy.title}</p>
                    </div>
                    <button type="button" onClick={onClose} aria-label="Close gallery manager" className="p-1 text-[#47505B] hover:text-[#0E1116] cursor-pointer">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="bg-[#F7F8F6] border border-dashed border-[#12352C]/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <p className="text-[13px] font-semibold text-[#0E1116]">Upload Project Images (JPG, PNG, WebP)</p>
                        <p className="text-[12px] text-[#47505B]">Up to 10 files per batch · Auto-resized and encoded to WebP.</p>
                    </div>
                    <label className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-4 py-2.5 rounded-[2px] text-[12px] font-semibold cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploading ? 'Optimizing...' : 'Choose Images'}</span>
                        <input
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp"
                            disabled={uploading}
                            onChange={handleUpload}
                            className="hidden"
                        />
                    </label>
                </div>

                {items.length === 0 ? (
                    <div className="p-8 border border-[#E3E6E2] text-center text-[14px] text-[#47505B]">
                        No gallery images uploaded for this project yet.
                    </div>
                ) : (
                    <div className="space-y-3">
                        {items.map((img, idx) => (
                            <div key={img.id} className="border border-[#E3E6E2] p-3 flex flex-col sm:flex-row sm:items-center gap-3">
                                <img
                                    src={img.image_path}
                                    alt={img.alt_text}
                                    className="w-24 h-16 object-cover border border-[#E3E6E2] shrink-0"
                                />
                                <div className="flex-1 space-y-1">
                                    <label className="text-[11px] font-semibold uppercase text-[#47505B]">
                                        Alt Text (Order #{idx + 1})
                                    </label>
                                    <input
                                        type="text"
                                        value={img.alt_text}
                                        onChange={(e) => updateAlt(idx, e.target.value)}
                                        className="w-full h-9 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                                    />
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                        type="button"
                                        disabled={idx === 0}
                                        onClick={() => moveItem(idx, -1)}
                                        aria-label="Move image up"
                                        className="w-8 h-8 border border-[#E3E6E2] inline-flex items-center justify-center rounded-[2px] disabled:opacity-40 cursor-pointer"
                                    >
                                        <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        disabled={idx === items.length - 1}
                                        onClick={() => moveItem(idx, 1)}
                                        aria-label="Move image down"
                                        className="w-8 h-8 border border-[#E3E6E2] inline-flex items-center justify-center rounded-[2px] disabled:opacity-40 cursor-pointer"
                                    >
                                        <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => deleteImage(img)}
                                        aria-label="Delete gallery image"
                                        className="w-8 h-8 border border-[#E5B8B4] text-[#7A231E] inline-flex items-center justify-center rounded-[2px] hover:bg-[#FDF4F3] cursor-pointer"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        ))}

                        <div className="pt-3 flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 border border-[#E3E6E2] text-[13px] rounded-[2px] cursor-pointer"
                            >
                                Close
                            </button>
                            <button
                                type="button"
                                disabled={savingOrder}
                                onClick={saveOrder}
                                className="ndc-press inline-flex items-center gap-1.5 bg-[#12352C] text-[#F7F8F6] px-5 py-2 rounded-[2px] text-[13px] font-semibold cursor-pointer"
                            >
                                <Save className="w-3.5 h-3.5" />
                                {savingOrder ? 'Saving...' : 'Save Order & Alt Text'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function CaseStudies({ caseStudies = [], trashedCount = 0, showTrashed = false }) {
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [galleryTarget, setGalleryTarget] = useState(null);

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
            client_name: item.client_name || '',
            client_website: item.client_website || '',
            category: item.category || 'consultancy',
            disciplines_text: (item.disciplines || []).join(', '),
            technologies_text: (item.technologies || []).join(', '),
            summary: item.summary || '',
            challenge: item.challenge || '',
            diagnosis: item.diagnosis || '',
            execution: item.execution || '',
            results: item.results || '',
            metrics: item.metrics && item.metrics.length > 0 ? item.metrics : [{ label: '', value: '' }],
            thumbnail_path: item.thumbnail_path || '/images/ndc/work-brand-system.webp',
            thumbnail: null,
            video_url: item.video_url || '',
            seo_title: item.seo_title || '',
            seo_description: item.seo_description || '',
            is_featured: Boolean(item.is_featured),
            is_published: Boolean(item.is_published),
            sort_order: item.sort_order ?? 10,
        });
        setShowForm(true);
    };

    const updateMetric = (idx, field, val) => {
        const next = data.metrics.map((row, i) => (i === idx ? { ...row, [field]: val } : row));
        setData('metrics', next);
    };

    const addMetricRow = () => {
        if (data.metrics.length < 6) {
            setData('metrics', [...data.metrics, { label: '', value: '' }]);
        }
    };

    const removeMetricRow = (idx) => {
        const next = data.metrics.filter((_, i) => i !== idx);
        setData('metrics', next.length ? next : [{ label: '', value: '' }]);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        transform((formData) => ({
            ...formData,
            disciplines: formData.disciplines_text
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            technologies: formData.technologies_text
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            metrics: (formData.metrics || []).filter((m) => m.label.trim() && m.value.trim()),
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
        if (window.confirm(`Archive "${item.title}"?`)) {
            router.delete(`/admin/work/${item.id}`, { preserveScroll: true });
        }
    };

    const handleRestore = (item) => {
        router.post(`/admin/work/${item.id}/restore`, {}, { preserveScroll: true });
    };

    return (
        <AdminLayout
            title="Work & Case Blueprints"
            subtitle="Manage portfolio case studies, multi-image galleries, technologies, measurable results, video reels, and SEO metadata."
        >
            <Head title="Work & Case Studies | NDC Admin" />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => router.get('/admin/work', {}, { preserveState: true, replace: true })}
                        className={`ndc-press px-3.5 py-2 text-[12px] font-semibold border rounded-[2px] cursor-pointer ${
                            !showTrashed
                                ? 'bg-[#12352C] text-white border-[#12352C]'
                                : 'bg-white border-[#E3E6E2] text-[#47505B]'
                        }`}
                    >
                        Active
                    </button>
                    <button
                        type="button"
                        onClick={() => router.get('/admin/work', { trashed: 1 }, { preserveState: true, replace: true })}
                        className={`ndc-press px-3.5 py-2 text-[12px] font-semibold border rounded-[2px] cursor-pointer ${
                            showTrashed
                                ? 'bg-[#7A231E] text-white border-[#7A231E]'
                                : 'bg-white border-[#E3E6E2] text-[#47505B]'
                        }`}
                    >
                        Archived ({trashedCount})
                    </button>
                </div>

                {!showTrashed && (
                    <button
                        type="button"
                        onClick={openCreate}
                        className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821] cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        Add Case Blueprint
                    </button>
                )}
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
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                            />
                            {errors.title && <p className="text-xs text-red-700">{errors.title}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Client Sector *</label>
                            <input
                                type="text"
                                required
                                value={data.client_sector}
                                onChange={(e) => setData('client_sector', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Client Name (optional)</label>
                            <input
                                type="text"
                                value={data.client_name}
                                onChange={(e) => setData('client_name', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Client Website (optional)</label>
                            <input
                                type="url"
                                placeholder="https://..."
                                value={data.client_website}
                                onChange={(e) => setData('client_website', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                            />
                            {errors.client_website && <p className="text-xs text-red-700">{errors.client_website}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Category</label>
                            <select
                                value={data.category}
                                onChange={(e) => setData('category', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                            >
                                <option value="consultancy">Consultancy</option>
                                <option value="video">Video</option>
                                <option value="graphics">Brand / Graphics</option>
                                <option value="development">Web / App Dev</option>
                                <option value="marketing">Marketing</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">
                                Disciplines (comma-separated) *
                            </label>
                            <input
                                type="text"
                                required
                                value={data.disciplines_text}
                                onChange={(e) => setData('disciplines_text', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">
                                Technologies / Tools Used (comma-separated)
                            </label>
                            <input
                                type="text"
                                placeholder="Laravel, React, DaVinci Resolve, Figma"
                                value={data.technologies_text}
                                onChange={(e) => setData('technologies_text', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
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
                            className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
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
                                className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Diagnosis *</label>
                            <textarea
                                rows={4}
                                required
                                value={data.diagnosis}
                                onChange={(e) => setData('diagnosis', e.target.value)}
                                className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Execution *</label>
                            <textarea
                                rows={4}
                                required
                                value={data.execution}
                                onChange={(e) => setData('execution', e.target.value)}
                                className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-[12px] font-semibold text-[#0E1116]">
                            Measurable Results &amp; Commercial Outcomes (optional)
                        </label>
                        <textarea
                            rows={2}
                            value={data.results}
                            onChange={(e) => setData('results', e.target.value)}
                            placeholder="Summarize verified business outcomes delivered..."
                            className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                        />
                    </div>

                    {/* Key Metrics Editor */}
                    <div className="space-y-3 bg-[#F7F8F6] border border-[#E3E6E2] p-4">
                        <div className="flex items-center justify-between">
                            <label className="text-[12px] font-semibold text-[#0E1116]">
                                Snapshot Metrics (displayed on Homepage Lead Card &amp; Detail Page)
                            </label>
                            {data.metrics.length < 6 && (
                                <button
                                    type="button"
                                    onClick={addMetricRow}
                                    className="text-[12px] font-semibold text-[#12352C] hover:underline cursor-pointer"
                                >
                                    + Add Metric
                                </button>
                            )}
                        </div>
                        <div className="space-y-2">
                            {data.metrics.map((row, idx) => (
                                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                                    <input
                                        type="text"
                                        placeholder="Label (e.g. Delivery Roadmap)"
                                        value={row.label}
                                        onChange={(e) => updateMetric(idx, 'label', e.target.value)}
                                        className="col-span-6 h-9 px-3 bg-white border border-[#E3E6E2] rounded-[2px] text-[13px]"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Value (e.g. 90 Days)"
                                        value={row.value}
                                        onChange={(e) => updateMetric(idx, 'value', e.target.value)}
                                        className="col-span-5 h-9 px-3 bg-white border border-[#E3E6E2] rounded-[2px] text-[13px]"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => removeMetricRow(idx)}
                                        aria-label="Remove metric row"
                                        className="col-span-1 h-9 inline-flex items-center justify-center text-[#7A231E] hover:bg-[#FDF4F3] rounded-[2px] cursor-pointer"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">
                                Cover Thumbnail (auto-optimized to WebP, max 4MB)
                            </label>
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(e) => setData('thumbnail', e.target.files?.[0] || null)}
                                className="w-full text-[13px]"
                            />
                            {errors.thumbnail && <p className="text-xs text-red-700">{errors.thumbnail}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">
                                Video URL (https:// YouTube / Vimeo / CDN MP4)
                            </label>
                            <input
                                type="url"
                                placeholder="https://www.youtube.com/watch?v=..."
                                value={data.video_url}
                                onChange={(e) => setData('video_url', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                            />
                            {errors.video_url && <p className="text-xs text-red-700">{errors.video_url}</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E3E6E2]">
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">SEO Title Override (optional)</label>
                            <input
                                type="text"
                                value={data.seo_title}
                                onChange={(e) => setData('seo_title', e.target.value)}
                                className="w-full h-9 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">SEO Meta Description Override (optional)</label>
                            <input
                                type="text"
                                value={data.seo_description}
                                onChange={(e) => setData('seo_description', e.target.value)}
                                className="w-full h-9 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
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
                                className="w-20 h-9 px-2 border border-[#E3E6E2] rounded-[2px]"
                            />
                        </div>
                    </div>

                    <div className="pt-3 flex gap-3">
                        <button
                            type="submit"
                            disabled={processing}
                            className="ndc-press bg-[#12352C] text-[#F7F8F6] px-6 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                        >
                            {processing ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Blueprint'}
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowForm(false)}
                            className="ndc-press border border-[#E3E6E2] px-5 py-2.5 rounded-[2px] text-[13px] cursor-pointer"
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
                            src={item.thumbnail_path || '/images/ndc/work-brand-system.webp'}
                            alt={item.title}
                            className="w-24 h-24 object-cover border border-[#E3E6E2] shrink-0"
                        />
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase text-[#12352C]">
                                    <span>{item.category}</span>
                                    {item.is_featured && <span className="text-[#C6923A]">· Featured</span>}
                                    {!item.is_published && <span className="text-red-700">· Draft</span>}
                                    <span className="text-[#47505B] normal-case font-normal">
                                        · {(item.images || []).length} gallery
                                    </span>
                                </div>
                                <h3 className="font-display text-lg text-[#0E1116] truncate">{item.title}</h3>
                                <p className="text-[12px] text-[#47505B] truncate">{item.client_sector}</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 pt-2">
                                {showTrashed ? (
                                    <button
                                        type="button"
                                        onClick={() => handleRestore(item)}
                                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#12352C] hover:underline cursor-pointer"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" /> Restore
                                    </button>
                                ) : (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => openEdit(item)}
                                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#12352C] hover:underline cursor-pointer"
                                        >
                                            <Edit3 className="w-3.5 h-3.5" /> Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setGalleryTarget(item)}
                                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0E1116] hover:underline cursor-pointer"
                                        >
                                            <Images className="w-3.5 h-3.5 text-[#C6923A]" /> Gallery ({(item.images || []).length})
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(item)}
                                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7A231E] hover:underline cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" /> Archive
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {galleryTarget && (
                <GalleryManagerModal
                    caseStudy={galleryTarget}
                    onClose={() => setGalleryTarget(null)}
                />
            )}
        </AdminLayout>
    );
}
