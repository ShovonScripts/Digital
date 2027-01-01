import React, { useEffect, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Edit3, Trash2, RotateCcw, X, Star, BadgeCheck } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { useConfirm } from '../../Components/ConfirmDialog';
import OptimizedImage from '../../Components/OptimizedImage';
import OptimisticNotice from '../../Components/OptimisticNotice';
import { useOptimisticList } from '../../hooks/useOptimisticList';
import { optimisticRequest } from '../../lib/optimisticRequest';

const EMPTY_FORM = {
    client_name: '',
    client_designation: '',
    company_name: '',
    content: '',
    rating: '',
    is_verified: false,
    is_featured: false,
    status: 'draft',
    sort_order: 10,
    avatar: null,
};

export default function Testimonials({ testimonials = [], trashedCount = 0, showTrashed = false }) {
    const confirm = useConfirm();
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [localTrashedCount, setLocalTrashedCount] = useState(trashedCount);
    const [notice, setNotice] = useState(null);
    const { items: rows, patchItem, removeItem } = useOptimisticList(testimonials);

    useEffect(() => {
        setLocalTrashedCount(trashedCount);
    }, [trashedCount]);

    const { data, setData, post, processing, errors, reset, transform } = useForm(EMPTY_FORM);

    const openCreate = () => {
        setEditingId(null);
        reset();
        setShowForm(true);
    };

    const openEdit = (item) => {
        setEditingId(item.id);
        setData({
            client_name: item.client_name || '',
            client_designation: item.client_designation || '',
            company_name: item.company_name || '',
            content: item.content || '',
            rating: item.rating ?? '',
            is_verified: Boolean(item.is_verified),
            is_featured: Boolean(item.is_featured),
            status: item.status || 'draft',
            sort_order: item.sort_order ?? 10,
            avatar: null,
        });
        setShowForm(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        transform((formData) => ({
            ...formData,
            rating: formData.rating === '' || formData.rating === null ? null : Number(formData.rating),
        }));

        const url = editingId ? `/admin/testimonials/${editingId}` : '/admin/testimonials';
        post(url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setShowForm(false);
                setEditingId(null);
                reset();
            },
        });
    };

    const handleQuickPatch = (item, patch, successLabel) => {
        setNotice(null);
        patchItem(
            item.id,
            patch,
            async (optimistic) => {
                const res = await optimisticRequest(`/admin/testimonials/${item.id}`, {
                    method: 'POST',
                    body: {
                        client_name: optimistic.client_name,
                        client_designation: optimistic.client_designation,
                        company_name: optimistic.company_name,
                        content: optimistic.content,
                        rating: optimistic.rating === '' || optimistic.rating === null ? null : Number(optimistic.rating),
                        is_verified: Boolean(optimistic.is_verified),
                        is_featured: Boolean(optimistic.is_featured),
                        status: optimistic.status,
                        sort_order: Number(optimistic.sort_order ?? 10),
                    },
                });
                return { ...res, item: res.testimonial || optimistic };
            },
            {
                onSuccess: () => setNotice({ type: 'success', message: successLabel }),
                onError: (err) => setNotice({ type: 'error', message: err.message }),
            }
        );
    };

    const handleArchive = async (item) => {
        if (!(await confirm({ title: 'Archive Testimonial', message: `Archive testimonial from ${item.client_name}?`, confirmLabel: 'Archive' }))) return;
        setNotice(null);
        setLocalTrashedCount((c) => c + 1);
        removeItem(
            item.id,
            () => optimisticRequest(`/admin/testimonials/${item.id}`, { method: 'DELETE' }),
            {
                onSuccess: (res) => setNotice({ type: 'success', message: res.message || 'Testimonial archived.' }),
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
            () => optimisticRequest(`/admin/testimonials/${item.id}/restore`, { method: 'POST' }),
            {
                onSuccess: (res) => setNotice({ type: 'success', message: res.message || 'Testimonial restored.' }),
                onError: (err) => {
                    setLocalTrashedCount((c) => c + 1);
                    setNotice({ type: 'error', message: err.message });
                },
            }
        );
    };

    return (
        <AdminLayout
            title="Verified Testimonials"
            subtitle="Only testimonials marked both Verified and Published appear publicly on the NDC website."
        >
            <Head title="Testimonials | NDC Admin" />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => router.get('/admin/testimonials', {}, { preserveState: true, replace: true })}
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
                        onClick={() => router.get('/admin/testimonials', { trashed: 1 }, { preserveState: true, replace: true })}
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
                    <button
                        type="button"
                        onClick={openCreate}
                        className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821] cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        Add Verified Testimonial
                    </button>
                )}
            </div>

            <OptimisticNotice notice={notice} onDismiss={() => setNotice(null)} />

            {showForm && (
                <form onSubmit={handleSubmit} className="bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-5">
                    <div className="flex items-center justify-between border-b border-[#E3E6E2] pb-4">
                        <h2 className="font-display text-2xl text-[#0E1116]">
                            {editingId ? 'Edit Client Testimonial' : 'New Client Testimonial'}
                        </h2>
                        <button type="button" onClick={() => setShowForm(false)} className="text-[#47505B] hover:text-[#0E1116] cursor-pointer">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Client Name *</label>
                            <input
                                type="text"
                                required
                                value={data.client_name}
                                onChange={(e) => setData('client_name', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                            />
                            {errors.client_name && <p className="text-xs text-red-700">{errors.client_name}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Designation *</label>
                            <input
                                type="text"
                                required
                                placeholder="Managing Director"
                                value={data.client_designation}
                                onChange={(e) => setData('client_designation', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                            />
                            {errors.client_designation && <p className="text-xs text-red-700">{errors.client_designation}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Company Name *</label>
                            <input
                                type="text"
                                required
                                value={data.company_name}
                                onChange={(e) => setData('company_name', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                            />
                            {errors.company_name && <p className="text-xs text-red-700">{errors.company_name}</p>}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-[12px] font-semibold text-[#0E1116]">Testimonial Content *</label>
                        <textarea
                            rows={4}
                            required
                            value={data.content}
                            onChange={(e) => setData('content', e.target.value)}
                            placeholder="Enter verbatim client quote approved for publication..."
                            className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        {errors.content && <p className="text-xs text-red-700">{errors.content}</p>}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Status</label>
                            <select
                                value={data.status}
                                onChange={(e) => setData('status', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                            >
                                <option value="draft">Draft</option>
                                <option value="published">Published</option>
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Rating (optional)</label>
                            <select
                                value={data.rating}
                                onChange={(e) => setData('rating', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                            >
                                <option value="">None</option>
                                <option value="5">5 / 5</option>
                                <option value="4">4 / 5</option>
                                <option value="3">3 / 5</option>
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Display Order</label>
                            <input
                                type="number"
                                min={0}
                                value={data.sort_order}
                                onChange={(e) => setData('sort_order', Number(e.target.value))}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-[#0E1116]">Photo / Logo (WebP)</label>
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(e) => setData('avatar', e.target.files?.[0] || null)}
                                className="w-full text-[12px] pt-1.5"
                            />
                            {errors.avatar && <p className="text-xs text-red-700">{errors.avatar}</p>}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-6 pt-1">
                        <label className="flex items-center gap-2 text-[13px] font-medium cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.is_verified}
                                onChange={(e) => setData('is_verified', e.target.checked)}
                            />
                            Verified Client Endorsement (required for public display)
                        </label>
                        <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.is_featured}
                                onChange={(e) => setData('is_featured', e.target.checked)}
                            />
                            Featured on Homepage
                        </label>
                    </div>

                    <div className="pt-3 flex gap-3">
                        <button
                            type="submit"
                            disabled={processing}
                            className="ndc-press bg-[#12352C] text-[#F7F8F6] px-6 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                        >
                            {processing ? 'Saving...' : editingId ? 'Save Changes' : 'Save Testimonial'}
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
                <div className="bg-white border border-[#E3E6E2] p-12 text-center space-y-2">
                    <p className="font-display text-2xl text-[#0E1116]">
                        {showTrashed ? 'No archived testimonials' : 'No client testimonials added yet'}
                    </p>
                    <p className="text-[14px] text-[#47505B] max-w-lg mx-auto">
                        {showTrashed
                            ? 'Archived endorsements appear here for recovery.'
                            : 'NDC does not display fabricated reviews. Add genuine client endorsements here and mark them both Verified and Published to showcase them publicly.'}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {rows.map((item) => (
                        <div key={item.id} className="bg-white border border-[#E3E6E2] p-6 flex flex-col justify-between space-y-4">
                            <div className="space-y-3">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        {item.avatar_path ? (
                                            <OptimizedImage
                                                src={item.avatar_path}
                                                alt={`${item.client_name}, ${item.company_name}`}
                                                width="44"
                                                height="44"
                                                sizes="44px"
                                                pictureClassName="shrink-0"
                                                className="w-11 h-11 rounded-full object-cover border border-[#E3E6E2]"
                                            />
                                        ) : (
                                            <div className="w-11 h-11 rounded-full bg-[#ECEEEB] text-[#12352C] font-display text-lg flex items-center justify-center">
                                                {(item.client_name || '?').charAt(0)}
                                            </div>
                                        )}
                                        <div>
                                            <p className="font-semibold text-[15px] text-[#0E1116]">{item.client_name}</p>
                                            <p className="text-[12px] text-[#47505B]">
                                                {item.client_designation}, {item.company_name}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5 justify-end">
                                        {showTrashed ? (
                                            <>
                                                <span
                                                    className={`px-2 py-0.5 text-[10px] font-semibold uppercase rounded-[2px] border ${
                                                        item.status === 'published'
                                                            ? 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]'
                                                            : 'bg-[#F7F8F6] text-[#47505B] border-[#E3E6E2]'
                                                    }`}
                                                >
                                                    {item.status}
                                                </span>
                                                {item.is_verified && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold uppercase bg-[#12352C] text-[#F7F8F6] rounded-[2px]">
                                                        <BadgeCheck className="w-3 h-3 text-[#C6923A]" /> Verified
                                                    </span>
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    aria-pressed={item.status === 'published'}
                                                    title="Toggle Published / Draft"
                                                    onClick={() => {
                                                        const nextStatus = item.status === 'published' ? 'draft' : 'published';
                                                        handleQuickPatch(
                                                            item,
                                                            { status: nextStatus },
                                                            nextStatus === 'published'
                                                                ? `${item.client_name} marked Published.`
                                                                : `${item.client_name} moved to Draft.`
                                                        );
                                                    }}
                                                    className={`ndc-press px-2 py-0.5 text-[10px] font-semibold uppercase rounded-[2px] border cursor-pointer ${
                                                        item.status === 'published'
                                                            ? 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]'
                                                            : 'bg-[#F7F8F6] text-[#47505B] border-[#E3E6E2]'
                                                    }`}
                                                >
                                                    {item.status}
                                                </button>
                                                <button
                                                    type="button"
                                                    aria-pressed={Boolean(item.is_verified)}
                                                    title="Toggle Verified status"
                                                    onClick={() => {
                                                        const nextVerified = !item.is_verified;
                                                        handleQuickPatch(
                                                            item,
                                                            { is_verified: nextVerified },
                                                            nextVerified
                                                                ? `${item.client_name} marked Verified.`
                                                                : `${item.client_name} marked Unverified.`
                                                        );
                                                    }}
                                                    className={`ndc-press inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold uppercase rounded-[2px] border cursor-pointer ${
                                                        item.is_verified
                                                            ? 'bg-[#12352C] text-[#F7F8F6] border-[#12352C]'
                                                            : 'bg-white text-[#47505B] border-[#E3E6E2] hover:border-[#12352C]'
                                                    }`}
                                                >
                                                    <BadgeCheck className={`w-3 h-3 ${item.is_verified ? 'text-[#C6923A]' : 'text-[#8C96A3]'}`} />
                                                    {item.is_verified ? 'Verified' : 'Verify'}
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>

                                <p className="text-[14px] text-[#0E1116] leading-relaxed italic">
                                    &ldquo;{item.content}&rdquo;
                                </p>

                                {item.rating && (
                                    <div className="flex items-center gap-1 text-[#C6923A]" aria-label={`Rating ${item.rating} of 5`}>
                                        {Array.from({ length: item.rating }).map((_, i) => (
                                            <Star key={i} className="w-3.5 h-3.5 fill-current" />
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="pt-3 border-t border-[#E3E6E2] flex items-center justify-between text-[12px]">
                                <span className="text-[#47505B]">
                                    Order #{item.sort_order} {item.is_featured ? '· Featured' : ''}
                                </span>
                                <div className="flex items-center gap-3">
                                    {showTrashed ? (
                                        <button
                                            type="button"
                                            onClick={() => handleRestore(item)}
                                            className="inline-flex items-center gap-1 font-semibold text-[#12352C] hover:underline cursor-pointer"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" /> Restore
                                        </button>
                                    ) : (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => openEdit(item)}
                                                className="inline-flex items-center gap-1 font-semibold text-[#12352C] hover:underline cursor-pointer"
                                            >
                                                <Edit3 className="w-3.5 h-3.5" /> Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleArchive(item)}
                                                className="inline-flex items-center gap-1 font-semibold text-[#7A231E] hover:underline cursor-pointer"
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
        </AdminLayout>
    );
}
