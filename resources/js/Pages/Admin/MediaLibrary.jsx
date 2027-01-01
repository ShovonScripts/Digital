import React, { useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Check, Copy, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { useConfirm } from '../../Components/ConfirmDialog';

function formatBytes(bytes) {
    const n = Number(bytes || 0);
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export default function MediaLibrary({ files = [], stats = {} }) {
    const confirm = useConfirm();
    const [filter, setFilter] = useState('all');
    const [copiedUrl, setCopiedUrl] = useState('');
    const form = useForm({ file: null });

    const visible = useMemo(() => {
        if (filter === 'in_use') return files.filter((f) => f.in_use);
        if (filter === 'unused') return files.filter((f) => !f.in_use);
        return files;
    }, [files, filter]);

    const upload = (e) => {
        e.preventDefault();
        if (!form.data.file) return;
        form.post('/admin/media', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => form.reset('file'),
        });
    };

    const copy = async (url) => {
        try {
            await navigator.clipboard.writeText(url);
            setCopiedUrl(url);
            setTimeout(() => setCopiedUrl(''), 1800);
        } catch {
            // ignore clipboard failure
        }
    };

    const remove = async (file) => {
        if (!(await confirm({ title: 'Delete Image Asset', message: `Delete unused image "${file.filename}" and its responsive variants?`, confirmLabel: 'Delete' }))) return;
        router.delete('/admin/media', {
            data: { path: file.path },
            preserveScroll: true,
        });
    };

    return (
        <AdminLayout
            title="Central Media Library"
            subtitle="Inspect all uploaded assets, copy public URLs, upload new WebP-optimized images, and safely remove unused files."
        >
            <Head title="Media Library | NDC Admin" />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                    { label: 'Total Assets', value: stats.total ?? 0 },
                    { label: 'In Use', value: stats.in_use ?? 0 },
                    { label: 'Unused / Orphan', value: stats.unused ?? 0 },
                    { label: 'Storage Used', value: formatBytes(stats.total_bytes ?? 0) },
                ].map((card) => (
                    <div key={card.label} className="bg-white border border-[#E3E6E2] p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6470]">{card.label}</p>
                        <p className="font-display text-2xl text-[#0E1116] mt-1">{card.value}</p>
                    </div>
                ))}
            </div>

            <div className="bg-white border border-[#E3E6E2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                    {[
                        { id: 'all', label: `All (${stats.total ?? 0})` },
                        { id: 'in_use', label: `In Use (${stats.in_use ?? 0})` },
                        { id: 'unused', label: `Unused (${stats.unused ?? 0})` },
                    ].map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setFilter(t.id)}
                            className={`px-3.5 py-2 text-[12.5px] font-semibold rounded-[2px] border cursor-pointer ${
                                filter === t.id ? 'bg-[#12352C] text-white border-[#12352C]' : 'bg-[#F7F8F6] border-[#E3E6E2] text-[#47505B]'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                <form onSubmit={upload} className="flex flex-wrap items-center gap-2.5">
                    <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => form.setData('file', e.target.files?.[0] || null)}
                        className="text-[12.5px]"
                    />
                    <button
                        type="submit"
                        disabled={!form.data.file || form.processing}
                        className="inline-flex items-center gap-1.5 bg-[#12352C] text-white px-4 py-2 text-[12.5px] font-semibold rounded-[2px] disabled:opacity-50 cursor-pointer"
                    >
                        <Upload className="w-3.5 h-3.5" />
                        {form.processing ? 'Uploading...' : 'Upload'}
                    </button>
                    {form.errors.file && <p className="text-xs text-[#7A231E] w-full">{form.errors.file}</p>}
                </form>
            </div>

            {visible.length === 0 ? (
                <div className="bg-white border border-[#E3E6E2] p-12 text-center space-y-2">
                    <ImageIcon className="w-8 h-8 mx-auto text-[#8C96A3]" />
                    <p className="font-display text-2xl text-[#0E1116]">No media files found</p>
                    <p className="text-[13.5px] text-[#5B6470]">Uploaded images across Work, Capabilities, Insights, Branding, and Library appear here automatically.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {visible.map((file) => (
                        <div key={file.path} className="bg-white border border-[#E3E6E2] overflow-hidden flex flex-col">
                            <div className="aspect-[3/2] bg-[#0E1116] overflow-hidden relative">
                                <img src={file.url} alt={file.filename} className="w-full h-full object-cover" loading="lazy" />
                                <span
                                    className={`absolute top-2.5 right-2.5 px-2 py-0.5 text-[10px] font-semibold uppercase rounded-[2px] border ${
                                        file.in_use
                                            ? 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]'
                                            : 'bg-[#FFF5E6] text-[#8A5A10] border-[#F0D5A8]'
                                    }`}
                                >
                                    {file.in_use ? 'In Use' : 'Unused'}
                                </span>
                            </div>
                            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                                <div className="space-y-1 min-w-0">
                                    <p className="text-[12px] font-mono text-[#0E1116] truncate" title={file.filename}>{file.filename}</p>
                                    <p className="text-[11.5px] text-[#5B6470]">
                                        {file.folder} · {formatBytes(file.size_bytes)}
                                        {file.variants_count > 0 ? ` · +${file.variants_count} sizes` : ''}
                                    </p>
                                </div>
                                <div className="flex items-center justify-between pt-2 border-t border-[#ECEEEB]">
                                    <button
                                        type="button"
                                        onClick={() => copy(file.url)}
                                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#12352C] hover:underline cursor-pointer"
                                    >
                                        {copiedUrl === file.url ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                        {copiedUrl === file.url ? 'Copied' : 'Copy URL'}
                                    </button>
                                    {!file.in_use && (
                                        <button
                                            type="button"
                                            onClick={() => remove(file)}
                                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7A231E] hover:underline cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" /> Delete
                                        </button>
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
