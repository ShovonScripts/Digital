import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Trash2, Save, Edit3, X } from 'lucide-react';
import AdminLayout from './AdminLayout';

function FaqEditCard({ faq, onCancel }) {
    const { data, setData, patch, processing } = useForm({
        category: faq.category || 'Engagement Model',
        question: faq.question || '',
        answer: faq.answer || '',
        sort_order: faq.sort_order ?? 1,
        is_published: Boolean(faq.is_published),
    });

    const handleUpdate = (e) => {
        e.preventDefault();
        patch(`/admin/faqs/${faq.id}`, {
            preserveScroll: true,
            onSuccess: () => onCancel(),
        });
    };

    return (
        <form onSubmit={handleUpdate} className="bg-[#F7F8F6] border border-[#12352C] p-5 space-y-4">
            <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#12352C]">
                    Editing FAQ #{faq.id}
                </p>
                <button type="button" onClick={onCancel} className="text-[#47505B] hover:text-[#0E1116] cursor-pointer">
                    <X className="w-4 h-4" />
                </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                    type="text"
                    required
                    value={data.category}
                    onChange={(e) => setData('category', e.target.value)}
                    className="h-10 px-3 bg-white border border-[#E3E6E2] rounded-[2px] text-[13px]"
                />
                <input
                    type="text"
                    required
                    value={data.question}
                    onChange={(e) => setData('question', e.target.value)}
                    className="sm:col-span-2 h-10 px-3 bg-white border border-[#E3E6E2] rounded-[2px] text-[14px]"
                />
                <input
                    type="number"
                    min={0}
                    value={data.sort_order}
                    onChange={(e) => setData('sort_order', Number(e.target.value))}
                    className="h-10 px-3 bg-white border border-[#E3E6E2] rounded-[2px] text-[13px]"
                    aria-label="Sort order"
                />
            </div>
            <textarea
                rows={3}
                required
                value={data.answer}
                onChange={(e) => setData('answer', e.target.value)}
                className="w-full p-3 bg-white border border-[#E3E6E2] rounded-[2px] text-[14px]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                    <input
                        type="checkbox"
                        checked={data.is_published}
                        onChange={(e) => setData('is_published', e.target.checked)}
                    />
                    Published
                </label>
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-4 py-2 border border-[#E3E6E2] bg-white text-[13px] rounded-[2px] cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={processing}
                        className="ndc-press inline-flex items-center gap-1.5 bg-[#12352C] text-[#F7F8F6] px-4 py-2 rounded-[2px] text-[13px] font-semibold cursor-pointer"
                    >
                        <Save className="w-3.5 h-3.5" />
                        {processing ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </form>
    );
}

export default function Faqs({ faqs = [] }) {
    const [showNew, setShowNew] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const { data, setData, post, processing, reset } = useForm({
        category: 'Engagement Model',
        question: '',
        answer: '',
        sort_order: faqs.length + 1,
        is_published: true,
    });

    const handleCreate = (e) => {
        e.preventDefault();
        post('/admin/faqs', {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setShowNew(false);
            },
        });
    };

    const handleDelete = (faq) => {
        if (window.confirm(`Delete FAQ: "${faq.question}"?`)) {
            router.delete(`/admin/faqs/${faq.id}`, { preserveScroll: true });
        }
    };

    return (
        <AdminLayout
            title="FAQs"
            subtitle="Create, edit, publish, or reorder the executive FAQ accordion displayed on the About page."
        >
            <Head title="FAQs | NDC Admin" />

            <div className="flex justify-end">
                <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821] cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    Add FAQ
                </button>
            </div>

            {showNew && (
                <form onSubmit={handleCreate} className="bg-white border border-[#E3E6E2] p-6 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <input
                            type="text"
                            required
                            placeholder="Category"
                            value={data.category}
                            onChange={(e) => setData('category', e.target.value)}
                            className="h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        <input
                            type="text"
                            required
                            placeholder="Question"
                            value={data.question}
                            onChange={(e) => setData('question', e.target.value)}
                            className="sm:col-span-2 h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                    </div>
                    <textarea
                        rows={3}
                        required
                        placeholder="Answer"
                        value={data.answer}
                        onChange={(e) => setData('answer', e.target.value)}
                        className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                    />
                    <button
                        type="submit"
                        disabled={processing}
                        className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer"
                    >
                        <Save className="w-4 h-4" />
                        Save FAQ
                    </button>
                </form>
            )}

            <div className="space-y-3">
                {faqs.map((faq) =>
                    editingId === faq.id ? (
                        <FaqEditCard key={faq.id} faq={faq} onCancel={() => setEditingId(null)} />
                    ) : (
                        <div key={faq.id} className="bg-white border border-[#E3E6E2] p-5 flex items-start justify-between gap-4">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em]">
                                    <span className="text-[#C6923A]">{faq.category}</span>
                                    <span className="text-[#A1AAB5]">· Order {faq.sort_order}</span>
                                    {!faq.is_published && <span className="text-red-700">· Draft</span>}
                                </div>
                                <h3 className="font-display text-xl text-[#0E1116]">{faq.question}</h3>
                                <p className="text-[14px] text-[#47505B] leading-relaxed">{faq.answer}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setEditingId(faq.id)}
                                    aria-label={`Edit FAQ ${faq.id}`}
                                    className="ndc-press inline-flex items-center justify-center w-9 h-9 border border-[#E3E6E2] text-[#12352C] hover:bg-[#F7F8F6] rounded-[2px] cursor-pointer"
                                >
                                    <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(faq)}
                                    aria-label={`Delete FAQ ${faq.id}`}
                                    className="ndc-press inline-flex items-center justify-center w-9 h-9 border border-[#E3E6E2] text-[#7A231E] hover:bg-[#FDF4F3] rounded-[2px] cursor-pointer"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )
                )}
            </div>
        </AdminLayout>
    );
}
