import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Trash2, Edit3, X, RotateCcw, Images, FolderPlus, Save } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { useConfirm } from '../../Components/ConfirmDialog';
import OptimizedImage from '../../Components/OptimizedImage';
import OptimisticNotice from '../../Components/OptimisticNotice';
import { ModalSkeleton } from '../../Components/Skeletons';
import { ModalErrorBoundary } from '../../Components/AppErrorBoundary';
import { EmptyState } from '../../Components/AsyncState';
import { useOptimisticList } from '../../hooks/useOptimisticList';
import { optimisticRequest } from '../../lib/optimisticRequest';

const GalleryManagerModal = lazy(() => import('../../Components/Admin/GalleryManagerModal'));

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
    gallery_uploads: [],
    video_url: '',
    seo_title: '',
    seo_description: '',
    is_featured: false,
    is_published: true,
    sort_order: 10,
};

function WorkCategoryManager({ categories = [], onClose }) {
    const confirm = useConfirm();
    const createForm = useForm({ name: '', short_label: '', slug: '', description: '', sort_order: categories.length + 1 });
    const [editingCat, setEditingCat] = useState(null);
    const editForm = useForm({ name: '', short_label: '', description: '', sort_order: 1 });

    const submitCreate = (e) => {
        e.preventDefault();
        createForm.post('/admin/work/categories', {
            preserveScroll: true,
            onSuccess: () => createForm.reset(),
        });
    };

    const startEdit = (cat) => {
        setEditingCat(cat.id);
        editForm.setData({
            name: cat.name || '',
            short_label: cat.short_label || '',
            description: cat.description || '',
            sort_order: cat.sort_order ?? 0,
        });
        editForm.clearErrors();
    };

    const submitEdit = (e) => {
        e.preventDefault();
        editForm.patch(`/admin/work/categories/${editingCat}`, {
            preserveScroll: true,
            onSuccess: () => setEditingCat(null),
        });
    };

    const deleteCat = async (cat) => {
        if (!(await confirm({ title: 'Delete Work Category', message: `Delete work category "${cat.name}"?`, confirmLabel: 'Delete' }))) return;
        router.delete(`/admin/work/categories/${cat.id}`, { preserveScroll: true });
    };

    return (
        <div className="bg-white border border-[#E3E6E2] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E3E6E2] pb-3">
                <div>
                    <h2 className="font-display text-xl text-[#0E1116]">Work Portfolio Categories</h2>
                    <p className="text-[12.5px] text-[#5B6470]">Powers the category dropdown and filter buttons on the Homepage and /work archive.</p>
                </div>
                <button type="button" onClick={onClose} className="text-[#47505B] hover:text-[#0E1116] cursor-pointer">
                    <X className="w-4 h-4" />
                </button>
            </div>

            <form onSubmit={submitCreate} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-3 space-y-1">
                    <label className="text-[11px] font-semibold">Category Name *</label>
                    <input
                        type="text"
                        required
                        placeholder="e.g. AI Automation"
                        value={createForm.data.name}
                        onChange={(e) => createForm.setData('name', e.target.value)}
                        className="w-full h-9 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                    />
                </div>
                <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11px] font-semibold">Short Label</label>
                    <input
                        type="text"
                        placeholder="e.g. AI Systems"
                        value={createForm.data.short_label}
                        onChange={(e) => createForm.setData('short_label', e.target.value)}
                        className="w-full h-9 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                    />
                </div>
                <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11px] font-semibold">Slug (optional)</label>
                    <input
                        type="text"
                        placeholder="ai-automation"
                        value={createForm.data.slug}
                        onChange={(e) => createForm.setData('slug', e.target.value)}
                        className="w-full h-9 px-3 border border-[#E3E6E2] rounded-[2px] text-[12px] font-mono"
                    />
                </div>
                <div className="sm:col-span-1 space-y-1">
                    <label className="text-[11px] font-semibold">Order</label>
                    <input
                        type="number"
                        min={0}
                        value={createForm.data.sort_order}
                        onChange={(e) => createForm.setData('sort_order', Number(e.target.value))}
                        className="w-full h-9 px-2 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                    />
                </div>
                <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11px] font-semibold">Description</label>
                    <input
                        type="text"
                        value={createForm.data.description}
                        onChange={(e) => createForm.setData('description', e.target.value)}
                        className="w-full h-9 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                    />
                </div>
                <div className="sm:col-span-2">
                    <button
                        type="submit"
                        disabled={createForm.processing}
                        className="w-full h-9 inline-flex items-center justify-center gap-1.5 bg-[#12352C] text-white text-[12.5px] font-semibold rounded-[2px] cursor-pointer"
                    >
                        <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                </div>
            </form>
            {(createForm.errors.name || createForm.errors.slug) && (
                <p className="text-xs text-[#7A231E]">{createForm.errors.name || createForm.errors.slug}</p>
            )}

            <div className="divide-y divide-[#ECEEEB] border-t border-[#ECEEEB]">
                {categories.map((cat) =>
                    editingCat === cat.id ? (
                        <form key={cat.id} onSubmit={submitEdit} className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                            <input
                                type="text"
                                required
                                value={editForm.data.name}
                                onChange={(e) => editForm.setData('name', e.target.value)}
                                className="sm:col-span-3 h-9 px-2 border border-[#12352C] rounded-[2px] text-[13px]"
                            />
                            <input
                                type="text"
                                placeholder="Short label"
                                value={editForm.data.short_label}
                                onChange={(e) => editForm.setData('short_label', e.target.value)}
                                className="sm:col-span-2 h-9 px-2 border border-[#12352C] rounded-[2px] text-[13px]"
                            />
                            <input
                                type="text"
                                placeholder="Description"
                                value={editForm.data.description}
                                onChange={(e) => editForm.setData('description', e.target.value)}
                                className="sm:col-span-3 h-9 px-2 border border-[#12352C] rounded-[2px] text-[13px]"
                            />
                            <input
                                type="number"
                                min={0}
                                value={editForm.data.sort_order}
                                onChange={(e) => editForm.setData('sort_order', Number(e.target.value))}
                                className="sm:col-span-1 h-9 px-2 border border-[#12352C] rounded-[2px] text-[13px]"
                            />
                            <div className="sm:col-span-3 flex gap-2 justify-end">
                                <button type="submit" disabled={editForm.processing} className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#12352C] text-white text-[12px] font-semibold rounded-[2px] cursor-pointer">
                                    <Save className="w-3 h-3" /> Save
                                </button>
                                <button type="button" onClick={() => setEditingCat(null)} className="px-3 py-1.5 border border-[#E3E6E2] text-[12px] rounded-[2px] cursor-pointer">
                                    Cancel
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div key={cat.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-[13px]">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-[#0E1116]">{cat.name}</span>
                                <span className="font-mono text-[11px] text-[#5B6470]">({cat.slug})</span>
                                {cat.short_label && <span className="text-[11px] text-[#12352C] bg-[#EDF5F1] px-2 py-0.5 rounded-[2px]">{cat.short_label}</span>}
                                <span className="text-[11px] text-[#8C96A3]">Order {cat.sort_order}</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <button type="button" onClick={() => startEdit(cat)} className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#12352C] hover:underline cursor-pointer">
                                    <Edit3 className="w-3.5 h-3.5" /> Edit
                                </button>
                                <button type="button" onClick={() => deleteCat(cat)} className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7A231E] hover:underline cursor-pointer">
                                    <Trash2 className="w-3.5 h-3.5" /> Delete
                                </button>
                            </div>
                        </div>
                    )
                )}
            </div>
        </div>
    );
}

export default function CaseStudies({ caseStudies = [], trashedCount = 0, showTrashed = false, staticThumbnails = [], workCategories = [] }) {
    const confirm = useConfirm();
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [showCategories, setShowCategories] = useState(false);
    const [galleryTarget, setGalleryTarget] = useState(null);
    const [localTrashedCount, setLocalTrashedCount] = useState(trashedCount);
    const [notice, setNotice] = useState(null);
    const { items: rows, patchItem, removeItem } = useOptimisticList(caseStudies);

    useEffect(() => {
        setLocalTrashedCount(trashedCount);
    }, [trashedCount]);

    const { data, setData, post, processing, errors, reset, transform } = useForm(EMPTY_FORM);

    const openCreate = () => {
        setEditingId(null);
        setData({
            ...EMPTY_FORM,
            category: workCategories[0]?.slug || 'consultancy',
        });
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
            gallery_uploads: [],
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

    const handleQuickToggle = (item, patch, successLabel) => {
        setNotice(null);
        patchItem(
            item.id,
            patch,
            async (optimistic) => {
                const res = await optimisticRequest(`/admin/work/${item.id}`, {
                    method: 'POST',
                    body: {
                        title: optimistic.title,
                        slug: optimistic.slug,
                        client_sector: optimistic.client_sector,
                        client_name: optimistic.client_name || null,
                        client_website: optimistic.client_website || null,
                        category: optimistic.category,
                        disciplines: Array.isArray(optimistic.disciplines) ? optimistic.disciplines : [],
                        summary: optimistic.summary,
                        challenge: optimistic.challenge,
                        diagnosis: optimistic.diagnosis,
                        execution: optimistic.execution,
                        results: optimistic.results || null,
                        video_url: optimistic.video_url || null,
                        seo_title: optimistic.seo_title || null,
                        seo_description: optimistic.seo_description || null,
                        is_featured: Boolean(optimistic.is_featured),
                        is_published: Boolean(optimistic.is_published),
                        sort_order: Number(optimistic.sort_order ?? 0),
                    },
                });
                return { ...res, item: res.caseStudy || optimistic };
            },
            {
                onSuccess: () => setNotice({ type: 'success', message: successLabel }),
                onError: (err) => setNotice({ type: 'error', message: err.message }),
            }
        );
    };

    const handleDelete = async (item) => {
        if (!(await confirm({ title: 'Archive Case Study', message: `Archive "${item.title}"?`, confirmLabel: 'Archive' }))) return;
        setNotice(null);
        setLocalTrashedCount((c) => c + 1);
        removeItem(
            item.id,
            () => optimisticRequest(`/admin/work/${item.id}`, { method: 'DELETE' }),
            {
                onSuccess: (res) => setNotice({ type: 'success', message: res.message || 'Case study archived.' }),
                onError: (err) => {
                    setLocalTrashedCount((c) => Math.max(0, c - 1));
                    setNotice({ type: 'error', message: err.message });
                },
            }
        );
    };

    const handleRestore = (item) => {
        setNotice(null);
        setLocalTrashedCount((c) => Math.max(0, c - 1));
        removeItem(
            item.id,
            () => optimisticRequest(`/admin/work/${item.id}/restore`, { method: 'POST' }),
            {
                onSuccess: (res) => setNotice({ type: 'success', message: res.message || 'Case study restored.' }),
                onError: (err) => {
                    setLocalTrashedCount((c) => c + 1);
                    setNotice({ type: 'error', message: err.message });
                },
            }
        );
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
                        Archived ({localTrashedCount})
                    </button>
                </div>

                {!showTrashed && (
                    <div className="flex flex-wrap items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => setShowCategories((v) => !v)}
                            className="ndc-press inline-flex items-center gap-2 border border-[#E3E6E2] bg-white text-[#0E1116] px-4 py-2.5 rounded-[2px] text-[13px] font-semibold hover:border-[#12352C] cursor-pointer"
                        >
                            <FolderPlus className="w-4 h-4 text-[#C6923A]" />
                            Categories ({workCategories.length})
                        </button>
                        <button
                            type="button"
                            onClick={openCreate}
                            className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821] cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            Add Case Blueprint
                        </button>
                    </div>
                )}
            </div>

            {showCategories && !showTrashed && (
                <WorkCategoryManager categories={workCategories} onClose={() => setShowCategories(false)} />
            )}

            <OptimisticNotice notice={notice} onDismiss={() => setNotice(null)} />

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

                    {Object.keys(errors).length > 0 && (
                        <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-3 text-[13px] space-y-1">
                            {Object.values(errors).map((msg, i) => (
                                <p key={i}>{msg}</p>
                            ))}
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                            <label className="block text-[12px] font-semibold text-[#0E1116]">URL Slug (optional)</label>
                            <input
                                type="text"
                                placeholder="auto-generated-from-title"
                                value={data.slug}
                                onChange={(e) => setData('slug', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px] font-mono"
                            />
                            {errors.slug && <p className="text-xs text-red-700">{errors.slug}</p>}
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
                                {(workCategories.length > 0
                                    ? workCategories
                                    : [
                                          { slug: 'consultancy', name: 'Consultancy' },
                                          { slug: 'video', name: 'Video' },
                                          { slug: 'graphics', name: 'Brand / Graphics' },
                                          { slug: 'development', name: 'Web / App Dev' },
                                          { slug: 'marketing', name: 'Marketing' },
                                      ]
                                ).map((cat) => (
                                    <option key={cat.slug} value={cat.slug}>
                                        {cat.name}
                                    </option>
                                ))}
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
                                Cover Thumbnail Upload (auto-optimized to WebP, max 4MB)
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

                    {staticThumbnails.length > 0 && (
                        <div className="space-y-2">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">
                                Or Select Built-In Cover Asset (used when no file is uploaded)
                            </label>
                            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                                {staticThumbnails.map((assetPath) => {
                                    const active = !data.thumbnail && data.thumbnail_path === assetPath;
                                    const label = assetPath.split('/').pop()?.replace('.webp', '') || assetPath;
                                    return (
                                        <button
                                            key={assetPath}
                                            type="button"
                                            title={label}
                                            aria-pressed={active}
                                            onClick={() => {
                                                setData((prev) => ({
                                                    ...prev,
                                                    thumbnail_path: assetPath,
                                                    thumbnail: null,
                                                }));
                                            }}
                                            className={`border-2 overflow-hidden rounded-[2px] cursor-pointer transition-colors ${
                                                active ? 'border-[#12352C] ring-1 ring-[#C6923A]' : 'border-[#E3E6E2] hover:border-[#47505B]'
                                            }`}
                                        >
                                            <img src={assetPath} alt={label} className="w-full aspect-[3/2] object-cover" />
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <label className="block text-[12px] font-semibold text-[#0E1116]">
                            {editingId ? 'Add Gallery Images (optional, up to 10)' : 'Initial Gallery Images (optional, up to 10)'}
                        </label>
                        <input
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => setData('gallery_uploads', Array.from(e.target.files || []))}
                            className="w-full text-[13px]"
                        />
                        {data.gallery_uploads.length > 0 && (
                            <p className="text-[12px] text-[#47505B]">{data.gallery_uploads.length} image(s) queued for upload.</p>
                        )}
                        {errors.gallery_uploads && <p className="text-xs text-red-700">{errors.gallery_uploads}</p>}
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

            {rows.length === 0 ? (
                <EmptyState
                    icon={Images}
                    title={showTrashed ? 'No archived case studies' : 'No case studies published yet'}
                    description={
                        showTrashed
                            ? 'Soft-deleted case studies appear here and can be restored with one click.'
                            : 'Click "Add Case Blueprint" above to publish your first portfolio entry.'
                    }
                />
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {rows.map((item) => (
                    <div key={item.id} className="bg-white border border-[#E3E6E2] p-5 flex gap-4">
                        <OptimizedImage
                            src={item.thumbnail_path || '/images/ndc/work-brand-system.webp'}
                            alt={item.title}
                            width="96"
                            height="96"
                            sizes="96px"
                            pictureClassName="shrink-0"
                            className="w-24 h-24 object-cover border border-[#E3E6E2] shrink-0"
                        />
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase text-[#12352C]">
                                    <span>{item.category}</span>
                                    {!showTrashed ? (
                                        <>
                                            <button
                                                type="button"
                                                aria-pressed={Boolean(item.is_featured)}
                                                title="Toggle featured on homepage"
                                                onClick={() => {
                                                    const nextFeatured = !item.is_featured;
                                                    handleQuickToggle(
                                                        item,
                                                        { is_featured: nextFeatured },
                                                        nextFeatured ? `"${item.title}" featured.` : `"${item.title}" unfeatured.`
                                                    );
                                                }}
                                                className={`ndc-press px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded-[2px] border cursor-pointer ${
                                                    item.is_featured
                                                        ? 'bg-[#FFF5E6] text-[#8A5A10] border-[#F0D5A8]'
                                                        : 'bg-white text-[#8C96A3] border-[#E3E6E2] hover:border-[#C6923A]'
                                                }`}
                                            >
                                                {item.is_featured ? 'Featured' : 'Feature'}
                                            </button>
                                            <button
                                                type="button"
                                                aria-pressed={Boolean(item.is_published)}
                                                title="Toggle Published / Draft"
                                                onClick={() => {
                                                    const nextPublished = !item.is_published;
                                                    handleQuickToggle(
                                                        item,
                                                        { is_published: nextPublished },
                                                        nextPublished ? `"${item.title}" published.` : `"${item.title}" moved to draft.`
                                                    );
                                                }}
                                                className={`ndc-press px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded-[2px] border cursor-pointer ${
                                                    item.is_published
                                                        ? 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]'
                                                        : 'bg-[#FDF4F3] text-[#7A231E] border-[#E5B8B4]'
                                                }`}
                                            >
                                                {item.is_published ? 'Live' : 'Draft'}
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            {item.is_featured && <span className="text-[#C6923A]">· Featured</span>}
                                            {!item.is_published && <span className="text-red-700">· Draft</span>}
                                        </>
                                    )}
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
                                        {item.preview_url && (
                                            <a
                                                href={item.preview_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#47505B] hover:text-[#12352C] hover:underline"
                                            >
                                                Preview
                                            </a>
                                        )}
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
            )}

            {galleryTarget && (
                <ModalErrorBoundary onClose={() => setGalleryTarget(null)}>
                    <Suspense fallback={<ModalSkeleton variant="gallery" label="Loading project gallery..." />}>
                        <GalleryManagerModal
                            caseStudy={galleryTarget}
                            onClose={() => setGalleryTarget(null)}
                        />
                    </Suspense>
                </ModalErrorBoundary>
            )}
        </AdminLayout>
    );
}
