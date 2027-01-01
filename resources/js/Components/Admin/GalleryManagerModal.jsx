import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { ArrowDown, ArrowUp, Save, Trash2, Upload, X } from 'lucide-react';
import OptimizedImage from '../OptimizedImage';
import { useConfirm } from '../ConfirmDialog';
import { useFocusTrap } from '../../hooks/useFocusTrap';

export default function GalleryManagerModal({ caseStudy, onClose }) {
    const confirm = useConfirm();
    const trapRef = useFocusTrap(true, { onEscape: onClose });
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
    const [errorMessage, setErrorMessage] = useState('');

    const extractError = (errors) => {
        if (!errors || typeof errors !== 'object') return 'Action failed. Please verify the selected files and try again.';
        const firstKey = Object.keys(errors)[0];
        return firstKey ? String(errors[firstKey]) : 'Action failed. Please verify the selected files and try again.';
    };

    const handleUpload = (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (!files.length) return;
        setErrorMessage('');
        setUploading(true);
        router.post(
            `/admin/work/${caseStudy.id}/images`,
            { images: files },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => onClose(),
                onError: (errs) => setErrorMessage(extractError(errs)),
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

    const updateField = (index, key, value) => {
        setItems((prev) => prev.map((it, idx) => (idx === index ? { ...it, [key]: value } : it)));
    };

    const saveOrder = () => {
        if (!items.length) return;
        setErrorMessage('');
        setSavingOrder(true);
        router.patch(
            `/admin/work/${caseStudy.id}/images/reorder`,
            { items },
            {
                preserveScroll: true,
                onSuccess: () => onClose(),
                onError: (errs) => setErrorMessage(extractError(errs)),
                onFinish: () => setSavingOrder(false),
            }
        );
    };

    const deleteImage = async (img) => {
        if (!(await confirm({ title: 'Remove Gallery Image', message: 'Remove this gallery image permanently?', confirmLabel: 'Remove' }))) return;
        setErrorMessage('');
        router.delete(`/admin/work/${caseStudy.id}/images/${img.id}`, {
            preserveScroll: true,
            onSuccess: () => setItems((prev) => prev.filter((it) => it.id !== img.id)),
            onError: (errs) => setErrorMessage(extractError(errs)),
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
                ref={trapRef}
                className="ndc-modal-enter w-full max-w-3xl max-h-[88vh] overflow-y-auto bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-[#E3E6E2] pb-4">
                    <div>
                        <h2 className="font-display text-2xl text-[#0E1116]">Project Gallery</h2>
                        <p className="text-[13px] text-[#47505B]">{caseStudy.title}</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close gallery manager"
                        className="p-1 text-[#47505B] hover:text-[#0E1116] cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {errorMessage && (
                    <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-3 text-[13px] font-medium">
                        {errorMessage}
                    </div>
                )}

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
                                <OptimizedImage
                                    src={img.image_path}
                                    alt={img.alt_text || `${caseStudy.title} gallery frame ${idx + 1}`}
                                    width="96"
                                    height="64"
                                    sizes="96px"
                                    pictureClassName="shrink-0"
                                    className="w-24 h-16 object-cover border border-[#E3E6E2] shrink-0"
                                />
                                <div className="flex-1 space-y-2">
                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold uppercase text-[#47505B]">
                                            Alt Text (Order #{idx + 1})
                                        </label>
                                        <input
                                            type="text"
                                            value={img.alt_text}
                                            onChange={(e) => updateField(idx, 'alt_text', e.target.value)}
                                            className="w-full h-9 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold uppercase text-[#47505B]">
                                            Caption (optional)
                                        </label>
                                        <input
                                            type="text"
                                            maxLength={255}
                                            value={img.caption}
                                            placeholder="Short caption displayed beneath this frame..."
                                            onChange={(e) => updateField(idx, 'caption', e.target.value)}
                                            className="w-full h-9 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]"
                                        />
                                    </div>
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
                                {savingOrder ? 'Saving...' : 'Save Order & Metadata'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
