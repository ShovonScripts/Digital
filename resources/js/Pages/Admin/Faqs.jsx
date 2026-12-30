import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Trash2, Save } from 'lucide-react';
import AdminLayout from './AdminLayout';

export default function Faqs({ faqs = [] }) {
    const [showNew, setShowNew] = useState(false);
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
            subtitle="Manage the executive FAQ accordion displayed on the About page."
        >
            <Head title="FAQs | NDC Admin" />

            <div className="flex justify-end">
                <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className="inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[3px] text-[13px] font-semibold hover:bg-[#0D2821] cursor-pointer"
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
                            className="h-10 px-3 border border-[#E3E6E2] rounded-[3px] text-[14px]"
                        />
                        <input
                            type="text"
                            required
                            placeholder="Question"
                            value={data.question}
                            onChange={(e) => setData('question', e.target.value)}
                            className="sm:col-span-2 h-10 px-3 border border-[#E3E6E2] rounded-[3px] text-[14px]"
                        />
                    </div>
                    <textarea
                        rows={3}
                        required
                        placeholder="Answer"
                        value={data.answer}
                        onChange={(e) => setData('answer', e.target.value)}
                        className="w-full p-3 border border-[#E3E6E2] rounded-[3px] text-[14px]"
                    />
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[3px] text-[13px] font-semibold cursor-pointer"
                    >
                        <Save className="w-4 h-4" />
                        Save FAQ
                    </button>
                </form>
            )}

            <div className="space-y-3">
                {faqs.map((faq) => (
                    <div key={faq.id} className="bg-white border border-[#E3E6E2] p-5 flex items-start justify-between gap-4">
                        <div className="space-y-1">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#C6923A]">
                                {faq.category}
                            </p>
                            <h3 className="font-display text-xl text-[#0E1116]">{faq.question}</h3>
                            <p className="text-[14px] text-[#47505B] leading-relaxed">{faq.answer}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => handleDelete(faq)}
                            aria-label="Delete FAQ"
                            className="inline-flex items-center justify-center w-9 h-9 border border-[#E3E6E2] text-[#7A231E] hover:bg-[#FDF4F3] rounded-[3px] shrink-0 cursor-pointer"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                ))}
            </div>
        </AdminLayout>
    );
}
