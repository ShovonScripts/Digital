import React, { lazy, Suspense, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Eye, FileCheck, Layers, PenLine, Plus, Save, Trash2, Briefcase, X } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { useConfirm } from '../../Components/ConfirmDialog';

const RichContent = lazy(() => import('../../Components/RichContent'));

const TABS = [
    { id: 'legal', label: 'Legal Pages', icon: FileCheck },
    { id: 'process', label: 'Operating Process', icon: Layers },
    { id: 'models', label: 'Engagement Models', icon: Briefcase },
];

function LegalPageEditor({ page }) {
    const confirm = useConfirm();
    const [preview, setPreview] = useState(false);
    const { data, setData, patch, processing, errors } = useForm({
        title: page.title || '',
        body_markdown: page.body_markdown || '',
        seo_title: page.seo_title || '',
        seo_description: page.seo_description || '',
    });

    const isCore = ['privacy', 'terms', 'sla'].includes(page.slug);

    const submit = (e) => {
        e.preventDefault();
        patch(`/admin/content/legal/${page.id}`, { preserveScroll: true });
    };

    const remove = async () => {
        if (!(await confirm({ title: 'Delete Legal Page', message: `Delete legal page "/legal/${page.slug}"?`, confirmLabel: 'Delete' }))) return;
        router.delete(`/admin/content/legal/${page.id}`, { preserveScroll: true });
    };

    return (
        <form onSubmit={submit} className="bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E6E2] pb-3">
                <div>
                    <h2 className="font-display text-2xl text-[#0E1116]">{page.title}</h2>
                    <p className="text-[12px] font-mono text-[#5B6470]">/legal/{page.slug}</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => setPreview((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E3E6E2] text-[12px] font-semibold rounded-[2px] cursor-pointer"
                    >
                        {preview ? <PenLine className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {preview ? 'Edit Markdown' : 'Preview'}
                    </button>
                    {!isCore && (
                        <button
                            type="button"
                            onClick={remove}
                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7A231E] hover:underline cursor-pointer"
                        >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                    )}
                </div>
            </div>

            {Object.keys(errors).length > 0 && (
                <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-3 text-[13px] space-y-1">
                    {Object.values(errors).map((msg, i) => (
                        <p key={i}>{msg}</p>
                    ))}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <label className="text-[12px] font-semibold">Page Title *</label>
                    <input
                        type="text"
                        required
                        value={data.title}
                        onChange={(e) => setData('title', e.target.value)}
                        className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-[12px] font-semibold">SEO Title Override (optional)</label>
                    <input
                        type="text"
                        value={data.seo_title}
                        onChange={(e) => setData('seo_title', e.target.value)}
                        className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                    />
                </div>
            </div>

            <div className="space-y-1">
                <label className="text-[12px] font-semibold">SEO Meta Description Override (optional)</label>
                <input
                    type="text"
                    value={data.seo_description}
                    onChange={(e) => setData('seo_description', e.target.value)}
                    className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                />
            </div>

            {preview ? (
                <div className="bg-[#F7F8F6] border border-[#E3E6E2] p-6">
                    <Suspense fallback={<p className="text-sm text-[#5B6470]">Loading preview...</p>}>
                        <RichContent content={data.body_markdown} />
                    </Suspense>
                </div>
            ) : (
                <div className="space-y-1.5">
                    <label className="text-[12px] font-semibold">Body Content (Markdown) *</label>
                    <textarea
                        rows={10}
                        required
                        value={data.body_markdown}
                        onChange={(e) => setData('body_markdown', e.target.value)}
                        className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13.5px] font-mono leading-relaxed"
                    />
                    <p className="text-[11.5px] text-[#5B6470]">
                        Supported tokens (auto-replaced from Site Settings):{' '}
                        <code className="bg-[#ECEEEB] px-1">{'{{company_name}}'}</code>{' '}
                        <code className="bg-[#ECEEEB] px-1">{'{{company_number}}'}</code>{' '}
                        <code className="bg-[#ECEEEB] px-1">{'{{office_address}}'}</code>{' '}
                        <code className="bg-[#ECEEEB] px-1">{'{{contact_email}}'}</code>{' '}
                        <code className="bg-[#ECEEEB] px-1">{'{{business_hours}}'}</code>
                    </p>
                </div>
            )}

            <button
                type="submit"
                disabled={processing}
                className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
            >
                <Save className="w-4 h-4" />
                {processing ? 'Saving...' : 'Save Legal Page'}
            </button>
        </form>
    );
}

function ProcessStageForm({ stage = null, nextOrder = 1, onCreated = null }) {
    const confirm = useConfirm();
    const isNew = stage === null;
    const { data, setData, post, patch, processing, errors, transform, reset } = useForm({
        step_number: stage?.step_number || String(nextOrder).padStart(2, '0'),
        title: stage?.title || '',
        duration_label: stage?.duration_label || '',
        window_label: stage?.window_label || '',
        home_summary: stage?.home_summary || '',
        process_summary: stage?.process_summary || '',
        outputs_text: (stage?.outputs || []).join('\n'),
        sort_order: stage?.sort_order ?? nextOrder,
        is_active: stage ? Boolean(stage.is_active) : true,
    });

    const submit = (e) => {
        e.preventDefault();
        transform((f) => ({
            step_number: f.step_number,
            title: f.title,
            duration_label: f.duration_label,
            window_label: f.window_label,
            home_summary: f.home_summary,
            process_summary: f.process_summary,
            outputs: f.outputs_text.split('\n').map((s) => s.trim()).filter(Boolean),
            sort_order: Number(f.sort_order ?? 0),
            is_active: Boolean(f.is_active),
        }));

        if (isNew) {
            post('/admin/content/process', {
                preserveScroll: true,
                onSuccess: () => {
                    reset();
                    if (onCreated) onCreated();
                },
            });
        } else {
            patch(`/admin/content/process/${stage.id}`, { preserveScroll: true });
        }
    };

    const remove = async () => {
        if (!(await confirm({ title: 'Delete Process Stage', message: `Delete process stage "${stage.title}"?`, confirmLabel: 'Delete' }))) return;
        router.delete(`/admin/content/process/${stage.id}`, { preserveScroll: true });
    };

    return (
        <form onSubmit={submit} className={`${isNew ? 'bg-[#FDFDFC] border-2 border-[#12352C]' : 'bg-white border border-[#E3E6E2]'} p-6 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E6E2] pb-3">
                <h3 className="font-display text-xl text-[#0E1116]">
                    {isNew ? 'New Process Stage' : `${stage.step_number} — ${stage.title}`}
                </h3>
                <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                        <input
                            type="checkbox"
                            checked={data.is_active}
                            onChange={(e) => setData('is_active', e.target.checked)}
                        />
                        Active
                    </label>
                    {!isNew && (
                        <button type="button" onClick={remove} className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7A231E] hover:underline cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                    )}
                </div>
            </div>

            {Object.keys(errors).length > 0 && (
                <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-2 text-[12.5px] space-y-0.5">
                    {Object.values(errors).map((msg, i) => (
                        <p key={i}>{msg}</p>
                    ))}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-2 space-y-1">
                    <label className="text-[12px] font-semibold">Step #</label>
                    <input type="text" required value={data.step_number} onChange={(e) => setData('step_number', e.target.value)} className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px] font-mono" />
                </div>
                <div className="md:col-span-4 space-y-1">
                    <label className="text-[12px] font-semibold">Stage Title *</label>
                    <input type="text" required value={data.title} onChange={(e) => setData('title', e.target.value)} className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                </div>
                <div className="md:col-span-2 space-y-1">
                    <label className="text-[12px] font-semibold">Home Duration</label>
                    <input type="text" required placeholder="Days 1–7" value={data.duration_label} onChange={(e) => setData('duration_label', e.target.value)} className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                </div>
                <div className="md:col-span-2 space-y-1">
                    <label className="text-[12px] font-semibold">Process Window</label>
                    <input type="text" required placeholder="Week 1" value={data.window_label} onChange={(e) => setData('window_label', e.target.value)} className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                </div>
                <div className="md:col-span-2 space-y-1">
                    <label className="text-[12px] font-semibold">Sort Order</label>
                    <input type="number" min={0} required value={data.sort_order} onChange={(e) => setData('sort_order', Number(e.target.value))} className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <label className="text-[12px] font-semibold">Homepage Short Summary *</label>
                    <textarea rows={3} required value={data.home_summary} onChange={(e) => setData('home_summary', e.target.value)} className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                </div>
                <div className="space-y-1">
                    <label className="text-[12px] font-semibold">Full /process Page Summary *</label>
                    <textarea rows={3} required value={data.process_summary} onChange={(e) => setData('process_summary', e.target.value)} className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                </div>
            </div>

            <div className="space-y-1">
                <label className="text-[12px] font-semibold">Stage Deliverables / Outputs (one per line) *</label>
                <textarea rows={4} required value={data.outputs_text} onChange={(e) => setData('outputs_text', e.target.value)} className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
            </div>

            <button type="submit" disabled={processing} className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-white px-5 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer">
                {isNew ? <Plus className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                {processing ? 'Saving...' : isNew ? 'Create Stage' : 'Save Stage'}
            </button>
        </form>
    );
}

function EngagementModelForm({ model = null, nextOrder = 1, onCreated = null }) {
    const confirm = useConfirm();
    const isNew = model === null;
    const { data, setData, post, patch, processing, errors, transform, reset } = useForm({
        code: model?.code || `Model ${String(nextOrder).padStart(2, '0')}`,
        name: model?.name || '',
        cadence: model?.cadence || '',
        ideal_for: model?.ideal_for || '',
        includes_text: (model?.includes || []).join('\n'),
        default_disciplines_text: (model?.default_disciplines || []).join('\n'),
        default_budget_tier: model?.default_budget_tier || '',
        default_timeline: model?.default_timeline || '',
        is_highlighted: Boolean(model?.is_highlighted),
        sort_order: model?.sort_order ?? nextOrder,
        is_active: model ? Boolean(model.is_active) : true,
    });

    const submit = (e) => {
        e.preventDefault();
        transform((f) => ({
            code: f.code,
            name: f.name,
            cadence: f.cadence,
            ideal_for: f.ideal_for,
            includes: f.includes_text.split('\n').map((s) => s.trim()).filter(Boolean),
            default_disciplines: f.default_disciplines_text.split('\n').map((s) => s.trim()).filter(Boolean),
            default_budget_tier: f.default_budget_tier || null,
            default_timeline: f.default_timeline || null,
            is_highlighted: Boolean(f.is_highlighted),
            sort_order: Number(f.sort_order ?? 0),
            is_active: Boolean(f.is_active),
        }));

        if (isNew) {
            post('/admin/content/models', {
                preserveScroll: true,
                onSuccess: () => {
                    reset();
                    if (onCreated) onCreated();
                },
            });
        } else {
            patch(`/admin/content/models/${model.id}`, { preserveScroll: true });
        }
    };

    const remove = async () => {
        if (!(await confirm({ title: 'Delete Engagement Model', message: `Delete engagement model "${model.name}"?`, confirmLabel: 'Delete' }))) return;
        router.delete(`/admin/content/models/${model.id}`, { preserveScroll: true });
    };

    return (
        <form onSubmit={submit} className={`${isNew ? 'bg-[#FDFDFC] border-2 border-[#12352C]' : 'bg-white border border-[#E3E6E2]'} p-6 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E6E2] pb-3">
                <h3 className="font-display text-xl text-[#0E1116]">
                    {isNew ? 'New Engagement Model' : `${model.code} — ${model.name}`}
                </h3>
                <div className="flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                        <input type="checkbox" checked={data.is_highlighted} onChange={(e) => setData('is_highlighted', e.target.checked)} />
                        Forest Highlight Card
                    </label>
                    <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                        <input type="checkbox" checked={data.is_active} onChange={(e) => setData('is_active', e.target.checked)} />
                        Active
                    </label>
                    {!isNew && (
                        <button type="button" onClick={remove} className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7A231E] hover:underline cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                    )}
                </div>
            </div>

            {Object.keys(errors).length > 0 && (
                <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-2 text-[12.5px] space-y-0.5">
                    {Object.values(errors).map((msg, i) => (
                        <p key={i}>{msg}</p>
                    ))}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-2 space-y-1">
                    <label className="text-[12px] font-semibold">Code</label>
                    <input type="text" required value={data.code} onChange={(e) => setData('code', e.target.value)} className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                </div>
                <div className="md:col-span-5 space-y-1">
                    <label className="text-[12px] font-semibold">Model Name *</label>
                    <input type="text" required value={data.name} onChange={(e) => setData('name', e.target.value)} className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                </div>
                <div className="md:col-span-3 space-y-1">
                    <label className="text-[12px] font-semibold">Cadence Label *</label>
                    <input type="text" required placeholder="4–10 Weeks · Fixed Scope" value={data.cadence} onChange={(e) => setData('cadence', e.target.value)} className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                </div>
                <div className="md:col-span-2 space-y-1">
                    <label className="text-[12px] font-semibold">Order</label>
                    <input type="number" min={0} required value={data.sort_order} onChange={(e) => setData('sort_order', Number(e.target.value))} className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                </div>
            </div>

            <div className="space-y-1">
                <label className="text-[12px] font-semibold">Ideal For Description *</label>
                <textarea rows={2} required value={data.ideal_for} onChange={(e) => setData('ideal_for', e.target.value)} className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <label className="text-[12px] font-semibold">Included Items (one per line) *</label>
                    <textarea rows={4} required value={data.includes_text} onChange={(e) => setData('includes_text', e.target.value)} className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                </div>
                <div className="space-y-1">
                    <label className="text-[12px] font-semibold">Audit Form Pre-selected Disciplines (optional, one per line)</label>
                    <textarea rows={4} value={data.default_disciplines_text} onChange={(e) => setData('default_disciplines_text', e.target.value)} className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <label className="text-[12px] font-semibold">Audit Form Default Budget Tier (optional)</label>
                    <input type="text" value={data.default_budget_tier} onChange={(e) => setData('default_budget_tier', e.target.value)} className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                </div>
                <div className="space-y-1">
                    <label className="text-[12px] font-semibold">Audit Form Default Timeline (optional)</label>
                    <input type="text" value={data.default_timeline} onChange={(e) => setData('default_timeline', e.target.value)} className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                </div>
            </div>

            <button type="submit" disabled={processing} className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-white px-5 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer">
                {isNew ? <Plus className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                {processing ? 'Saving...' : isNew ? 'Create Model' : 'Save Model'}
            </button>
        </form>
    );
}

export default function Content({ legalPages = [], processStages = [], engagementModels = [] }) {
    const [activeTab, setActiveTab] = useState('legal');
    const [showNewLegal, setShowNewLegal] = useState(false);
    const [showNewStage, setShowNewStage] = useState(false);
    const [showNewModel, setShowNewModel] = useState(false);

    const newLegalForm = useForm({ slug: '', title: '', body_markdown: '', seo_title: '', seo_description: '' });

    const submitNewLegal = (e) => {
        e.preventDefault();
        newLegalForm.post('/admin/content/legal', {
            preserveScroll: true,
            onSuccess: () => {
                newLegalForm.reset();
                setShowNewLegal(false);
            },
        });
    };

    const nextStageOrder = processStages.length > 0 ? Math.max(...processStages.map((s) => Number(s.sort_order) || 0)) + 1 : 1;
    const nextModelOrder = engagementModels.length > 0 ? Math.max(...engagementModels.map((m) => Number(m.sort_order) || 0)) + 1 : 1;

    return (
        <AdminLayout
            title="Pages, Process & Legal"
            subtitle="Edit legal policies (Privacy, Terms, SLA), the 4-stage Operating Process, and Engagement Models across the public site."
        >
            <Head title="Pages, Process & Legal | NDC Admin" />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                    {TABS.map((tab) => {
                        const Icon = tab.icon;
                        const active = tab.id === activeTab;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold rounded-[2px] border cursor-pointer ${
                                    active
                                        ? 'bg-[#0E1116] text-[#F7F8F6] border-[#0E1116]'
                                        : 'bg-white text-[#47505B] border-[#E3E6E2] hover:border-[#0E1116]'
                                }`}
                            >
                                <Icon className={`w-4 h-4 ${active ? 'text-[#C6923A]' : ''}`} />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                {activeTab === 'legal' && (
                    <button
                        type="button"
                        onClick={() => setShowNewLegal((v) => !v)}
                        className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-white px-4 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer"
                    >
                        {showNewLegal ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        {showNewLegal ? 'Close' : 'Add Legal Page'}
                    </button>
                )}
                {activeTab === 'process' && (
                    <button
                        type="button"
                        onClick={() => setShowNewStage((v) => !v)}
                        className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-white px-4 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer"
                    >
                        {showNewStage ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        {showNewStage ? 'Close' : 'Add Stage'}
                    </button>
                )}
                {activeTab === 'models' && (
                    <button
                        type="button"
                        onClick={() => setShowNewModel((v) => !v)}
                        className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-white px-4 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer"
                    >
                        {showNewModel ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        {showNewModel ? 'Close' : 'Add Model'}
                    </button>
                )}
            </div>

            {activeTab === 'legal' && (
                <div className="space-y-6">
                    {showNewLegal && (
                        <form onSubmit={submitNewLegal} className="bg-[#FDFDFC] border-2 border-[#12352C] p-6 space-y-4">
                            <h3 className="font-display text-xl text-[#0E1116]">New Legal / Policy Page</h3>
                            {Object.keys(newLegalForm.errors).length > 0 && (
                                <p className="text-xs text-[#7A231E]">{Object.values(newLegalForm.errors).join(' · ')}</p>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <input type="text" required placeholder="URL slug (e.g. cookies)" value={newLegalForm.data.slug} onChange={(e) => newLegalForm.setData('slug', e.target.value)} className="h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px] font-mono" />
                                <input type="text" required placeholder="Title (e.g. Cookie Policy)" value={newLegalForm.data.title} onChange={(e) => newLegalForm.setData('title', e.target.value)} className="h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[13px]" />
                            </div>
                            <textarea rows={6} required placeholder="Policy body in Markdown..." value={newLegalForm.data.body_markdown} onChange={(e) => newLegalForm.setData('body_markdown', e.target.value)} className="w-full p-3 border border-[#E3E6E2] rounded-[2px] text-[13px] font-mono" />
                            <button type="submit" disabled={newLegalForm.processing} className="inline-flex items-center gap-2 bg-[#12352C] text-white px-5 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer">
                                <Plus className="w-4 h-4" /> Create Legal Page
                            </button>
                        </form>
                    )}
                    {legalPages.map((page) => (
                        <LegalPageEditor key={`${page.id}-${page.updated_at || ''}`} page={page} />
                    ))}
                </div>
            )}

            {activeTab === 'process' && (
                <div className="space-y-6">
                    {showNewStage && <ProcessStageForm nextOrder={nextStageOrder} onCreated={() => setShowNewStage(false)} />}
                    {processStages.map((stage) => (
                        <ProcessStageForm key={`${stage.id}-${stage.updated_at || ''}`} stage={stage} />
                    ))}
                </div>
            )}

            {activeTab === 'models' && (
                <div className="space-y-6">
                    {showNewModel && <EngagementModelForm nextOrder={nextModelOrder} onCreated={() => setShowNewModel(false)} />}
                    {engagementModels.map((model) => (
                        <EngagementModelForm key={`${model.id}-${model.updated_at || ''}`} model={model} />
                    ))}
                </div>
            )}
        </AdminLayout>
    );
}
