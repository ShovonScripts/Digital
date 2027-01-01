import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Archive,
    Calendar,
    Clock,
    ExternalLink,
    Eye,
    FileText,
    FolderPlus,
    PenLine,
    Plus,
    RotateCcw,
    Save,
    Loader2,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import AdminLayout from './AdminLayout';
import { useConfirm } from '../../Components/ConfirmDialog';
import { toast } from '../../lib/toast';

const POST_DRAFT_KEY = 'ndc_admin_post_draft_v1';
import { ArticlePreviewSkeleton, ListRowsSkeleton } from '../../Components/Skeletons';
import { EmptyState, ErrorBanner } from '../../Components/AsyncState';
import { useDebouncedSearch } from '../../hooks/useDebouncedSearch';

const RichContent = lazy(() => import('../../Components/RichContent'));

const STATUS_BADGES = {
    published: 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]',
    scheduled: 'bg-[#FDF7EB] text-[#8F641D] border-[#E8D0A0]',
    draft: 'bg-[#F1F3F2] text-[#47505B] border-[#D6DBD8]',
};

function toDatetimeLocal(isoString) {
    if (!isoString) return '';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    // Match server UTC interpretation so editing never shifts timestamps by local timezone offset.
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

function estimateReadingMinutes(text) {
    const words = String(text || '')
        .replace(/[#*_`>\[\]()!\-]+/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 220));
}

function emptyPostForm(defaultAuthorId = '') {
    return {
        title: '',
        slug: '',
        excerpt: '',
        content: '',
        category_id: '',
        author_id: defaultAuthorId,
        author_title: '',
        tags: '',
        status: 'draft',
        published_at: '',
        seo_title: '',
        seo_description: '',
        canonical_url: '',
        featured_image: null,
        remove_featured_image: false,
    };
}

export default function Posts({
    posts,
    categories = [],
    authors = [],
    filters = {},
    counts = {},
    trashedCount = 0,
}) {
    const confirm = useConfirm();
    const [editing, setEditing] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [showCategories, setShowCategories] = useState(false);
    const [previewMode, setPreviewMode] = useState(false);
    const contentRef = useRef(null);

    const { search, setSearch, isSearching, searchError, retrySearch, clearSearchError, triggerSearch, triggerFilter } = useDebouncedSearch({
        endpoint: '/admin/insights',
        initialSearch: filters.search || '',
        only: ['posts', 'counts', 'trashedCount', 'filters'],
        defaults: { status: 'all' },
        delay: 350,
        getParams: (normalizedSearch, overrides = {}) => ({
            search: normalizedSearch,
            status: overrides.status !== undefined ? overrides.status : filters.status || 'all',
            trashed: overrides.trashed !== undefined ? overrides.trashed : filters.trashed ? '1' : '',
        }),
    });

    const defaultAuthorId = authors[0]?.id ? String(authors[0].id) : '';
    const form = useForm(emptyPostForm(defaultAuthorId));
    const categoryForm = useForm({ name: '', description: '' });

    const estimatedMins = useMemo(() => estimateReadingMinutes(form.data.content), [form.data.content]);

    const openCreate = () => {
        setEditing(null);
        setPreviewMode(false);
        const base = emptyPostForm(defaultAuthorId);
        try {
            const raw = localStorage.getItem(POST_DRAFT_KEY);
            if (raw) {
                const draft = JSON.parse(raw);
                if (draft && typeof draft === 'object' && (draft.title || draft.content)) {
                    Object.assign(base, {
                        title: String(draft.title || ''),
                        slug: String(draft.slug || ''),
                        excerpt: String(draft.excerpt || ''),
                        content: String(draft.content || ''),
                        tags: String(draft.tags || ''),
                    });
                    toast.info('Unsaved article draft restored.');
                }
            }
        } catch {
            // ignore corrupted draft
        }
        form.setData(base);
        form.clearErrors();
        setShowForm(true);
    };

    const openEdit = (post) => {
        setEditing(post);
        setPreviewMode(false);
        form.setData({
            title: post.title || '',
            slug: post.slug || '',
            excerpt: post.excerpt || '',
            content: post.content || '',
            category_id: post.category_id ? String(post.category_id) : '',
            author_id: post.author_id ? String(post.author_id) : defaultAuthorId,
            author_title: post.author_title || '',
            tags: Array.isArray(post.tags) ? post.tags.join(', ') : '',
            status: post.status || 'draft',
            published_at: toDatetimeLocal(post.published_at),
            seo_title: post.seo_title || '',
            seo_description: post.seo_description || '',
            canonical_url: post.canonical_url || '',
            featured_image: null,
            remove_featured_image: false,
        });
        form.clearErrors();
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditing(null);
        setPreviewMode(false);
        form.clearErrors();
    };

    const insertSnippet = (before, after = '', placeholder = 'text') => {
        const el = contentRef.current;
        const current = form.data.content || '';
        if (!el) {
            form.setData('content', `${current}${before}${placeholder}${after}`);
            return;
        }
        const start = el.selectionStart ?? current.length;
        const end = el.selectionEnd ?? current.length;
        const selected = current.slice(start, end) || placeholder;
        const next = `${current.slice(0, start)}${before}${selected}${after}${current.slice(end)}`;
        form.setData('content', next);
        setTimeout(() => {
            el.focus();
            el.setSelectionRange(start + before.length, start + before.length + selected.length);
        }, 0);
    };

    useEffect(() => {
        if (!showForm || editing) return;
        const timer = setTimeout(() => {
            try {
                if (form.data.title.trim() || form.data.content.trim()) {
                    localStorage.setItem(
                        POST_DRAFT_KEY,
                        JSON.stringify({
                            title: form.data.title,
                            slug: form.data.slug,
                            excerpt: form.data.excerpt,
                            content: form.data.content,
                            tags: form.data.tags,
                        })
                    );
                }
            } catch {
                // ignore storage errors
            }
        }, 500);
        return () => clearTimeout(timer);
    }, [showForm, editing, form.data.title, form.data.slug, form.data.excerpt, form.data.content, form.data.tags]);

    const submitPost = (e) => {
        e.preventDefault();
        const url = editing ? `/admin/insights/${editing.id}` : '/admin/insights';
        form.post(url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                if (!editing) {
                    try {
                        localStorage.removeItem(POST_DRAFT_KEY);
                    } catch {
                        // ignore
                    }
                }
                closeForm();
            },
        });
    };

    const submitCategory = (e) => {
        e.preventDefault();
        categoryForm.post('/admin/insights/categories', {
            preserveScroll: true,
            onSuccess: () => categoryForm.reset(),
        });
    };

    const navigateFilters = (overrides = {}) => {
        triggerFilter(overrides);
    };

    const handleDelete = async (post) => {
        if (!(await confirm({ title: 'Archive Article', message: `Archive article "${post.title}"?`, confirmLabel: 'Archive' }))) return;
        router.delete(`/admin/insights/${post.id}`, { preserveScroll: true });
    };

    const handleRestore = (post) => {
        router.post(`/admin/insights/${post.id}/restore`, {}, { preserveScroll: true });
    };

    const handleDeleteCategory = async (cat) => {
        if (!(await confirm({ title: 'Remove Category', message: `Remove category "${cat.name}"? Existing articles will remain intact.`, confirmLabel: 'Remove' }))) return;
        router.delete(`/admin/insights/categories/${cat.id}`, { preserveScroll: true });
    };

    const items = posts?.data || [];

    return (
        <AdminLayout
            title="Insights & Editorial CMS"
            subtitle="Author, schedule, and publish SEO-ready briefings with categories, tags, and Open Graph metadata."
        >
            <Head title="Insights & Blog | NDC Admin" />

            {/* Top Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-1.5">
                    {[
                        { key: 'all', label: `All (${counts.all ?? 0})` },
                        { key: 'published', label: `Published (${counts.published ?? 0})` },
                        { key: 'scheduled', label: `Scheduled (${counts.scheduled ?? 0})` },
                        { key: 'draft', label: `Drafts (${counts.draft ?? 0})` },
                    ].map((tab) => {
                        const active = !filters.trashed && (filters.status || 'all') === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => navigateFilters({ status: tab.key, trashed: '' })}
                                className={`px-3 py-1.5 text-[13px] font-medium rounded-[2px] border cursor-pointer ${
                                    active
                                        ? 'bg-[#0E1116] text-white border-[#0E1116]'
                                        : 'bg-white text-[#47505B] border-[#E3E6E2] hover:border-[#0E1116]'
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                    <button
                        type="button"
                        onClick={() => navigateFilters({ status: 'all', trashed: '1' })}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium rounded-[2px] border cursor-pointer ${
                            filters.trashed
                                ? 'bg-[#7A231E] text-white border-[#7A231E]'
                                : 'bg-white text-[#47505B] border-[#E3E6E2] hover:border-[#7A231E]'
                        }`}
                    >
                        <Archive className="w-3.5 h-3.5" />
                        Archived ({trashedCount})
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => setShowCategories((prev) => !prev)}
                        className="ndc-press inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E3E6E2] text-[#0E1116] text-[13px] font-semibold rounded-[2px] hover:border-[#0E1116] cursor-pointer"
                    >
                        <FolderPlus className="w-4 h-4 text-[#C6923A]" />
                        Categories ({categories.length})
                    </button>
                    <button
                        type="button"
                        onClick={openCreate}
                        className="ndc-press inline-flex items-center gap-1.5 px-4 py-2 bg-[#12352C] text-[#F7F8F6] text-[13px] font-semibold rounded-[2px] hover:bg-[#0D2821] cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        New Article
                    </button>
                </div>
            </div>

            {/* Category Manager Panel */}
            {showCategories && (
                <div className="bg-white border border-[#E3E6E2] p-6 space-y-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="font-display text-xl text-[#0E1116]">Editorial Categories</h2>
                            <p className="text-[13px] text-[#5B6470]">Organize public insights by advisory discipline.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowCategories(false)}
                            className="p-1.5 text-[#5B6470] hover:text-[#0E1116] cursor-pointer"
                            aria-label="Close categories panel"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <form onSubmit={submitCategory} className="grid grid-cols-1 md:grid-cols-12 gap-3">
                        <div className="md:col-span-4">
                            <input
                                type="text"
                                value={categoryForm.data.name}
                                onChange={(e) => categoryForm.setData('name', e.target.value)}
                                placeholder="Category name (e.g. Digital Strategy)"
                                className="w-full border border-[#D4D9D5] px-3 py-2 text-[14px] rounded-[2px]"
                                required
                            />
                            {categoryForm.errors.name && (
                                <p className="text-xs text-[#7A231E] mt-1">{categoryForm.errors.name}</p>
                            )}
                        </div>
                        <div className="md:col-span-6">
                            <input
                                type="text"
                                value={categoryForm.data.description}
                                onChange={(e) => categoryForm.setData('description', e.target.value)}
                                placeholder="Short editorial description (optional)"
                                className="w-full border border-[#D4D9D5] px-3 py-2 text-[14px] rounded-[2px]"
                            />
                        </div>
                        <div className="md:col-span-2">
                            <button
                                type="submit"
                                disabled={categoryForm.processing}
                                className="ndc-press w-full py-2 px-3 bg-[#0E1116] text-white text-[13px] font-semibold rounded-[2px] cursor-pointer disabled:opacity-60"
                            >
                                Add Category
                            </button>
                        </div>
                    </form>

                    <div className="flex flex-wrap gap-2">
                        {categories.map((cat) => (
                            <div
                                key={cat.id}
                                className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#F7F8F6] border border-[#E3E6E2] text-[13px]"
                            >
                                <span className="font-medium text-[#0E1116]">{cat.name}</span>
                                <span className="text-[11px] text-[#5B6470]">({cat.posts_count ?? 0})</span>
                                <button
                                    type="button"
                                    onClick={() => handleDeleteCategory(cat)}
                                    className="text-[#8C96A3] hover:text-[#7A231E] cursor-pointer"
                                    title={`Delete ${cat.name}`}
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Create / Edit Article Form */}
            {showForm && (
                <form onSubmit={submitPost} className="bg-white border border-[#0E1116]/25 p-6 md:p-8 space-y-6">
                    <div className="flex items-center justify-between border-b border-[#E3E6E2] pb-4">
                        <div>
                            <h2 className="font-display text-2xl text-[#0E1116]">
                                {editing ? 'Edit Editorial Article' : 'Compose New Article'}
                            </h2>
                            <p className="text-[13px] text-[#5B6470] mt-0.5">
                                Estimated reading time: <strong>{estimatedMins} min</strong> · Safe Markdown formatting enabled.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={closeForm}
                            className="p-2 text-[#5B6470] hover:text-[#0E1116] cursor-pointer"
                            aria-label="Close article editor"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#47505B] mb-1.5">
                                Article Title *
                            </label>
                            <input
                                type="text"
                                value={form.data.title}
                                onChange={(e) => form.setData('title', e.target.value)}
                                className="w-full border border-[#D4D9D5] px-3.5 py-2.5 text-[14px] rounded-[2px]"
                                required
                            />
                            {form.errors.title && <p className="text-xs text-[#7A231E] mt-1">{form.errors.title}</p>}
                        </div>

                        <div>
                            <label className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#47505B] mb-1.5">
                                URL Slug (auto-generated if blank)
                            </label>
                            <input
                                type="text"
                                value={form.data.slug}
                                onChange={(e) => form.setData('slug', e.target.value)}
                                placeholder="e.g. b2b-digital-consolidation-blueprint"
                                className="w-full border border-[#D4D9D5] px-3.5 py-2.5 text-[14px] font-mono rounded-[2px]"
                            />
                            {form.errors.slug && <p className="text-xs text-[#7A231E] mt-1">{form.errors.slug}</p>}
                        </div>
                    </div>

                    <div>
                        <label className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#47505B] mb-1.5">
                            Executive Summary / Excerpt *
                        </label>
                        <textarea
                            rows={2}
                            value={form.data.excerpt}
                            onChange={(e) => form.setData('excerpt', e.target.value)}
                            className="w-full border border-[#D4D9D5] px-3.5 py-2.5 text-[14px] rounded-[2px]"
                            required
                        />
                        {form.errors.excerpt && <p className="text-xs text-[#7A231E] mt-1">{form.errors.excerpt}</p>}
                    </div>

                    {/* Metadata Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div>
                            <label className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#47505B] mb-1.5">
                                Category
                            </label>
                            <select
                                value={form.data.category_id}
                                onChange={(e) => form.setData('category_id', e.target.value)}
                                className="w-full border border-[#D4D9D5] px-3 py-2.5 text-[14px] rounded-[2px] bg-white"
                            >
                                <option value="">Uncategorized</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#47505B] mb-1.5">
                                Author
                            </label>
                            <select
                                value={form.data.author_id}
                                onChange={(e) => form.setData('author_id', e.target.value)}
                                className="w-full border border-[#D4D9D5] px-3 py-2.5 text-[14px] rounded-[2px] bg-white"
                            >
                                {authors.map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#47505B] mb-1.5">
                                Publication Status *
                            </label>
                            <select
                                value={form.data.status}
                                onChange={(e) => form.setData('status', e.target.value)}
                                className="w-full border border-[#D4D9D5] px-3 py-2.5 text-[14px] rounded-[2px] bg-white"
                            >
                                <option value="draft">Draft</option>
                                <option value="scheduled">Scheduled</option>
                                <option value="published">Published</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#47505B] mb-1.5">
                                {form.data.status === 'scheduled' ? 'Schedule Date & Time (UTC) *' : 'Publish Date (UTC, optional)'}
                            </label>
                            <input
                                type="datetime-local"
                                value={form.data.published_at}
                                onChange={(e) => form.setData('published_at', e.target.value)}
                                required={form.data.status === 'scheduled'}
                                className="w-full border border-[#D4D9D5] px-3 py-2.5 text-[14px] rounded-[2px]"
                            />
                            {form.errors.published_at && (
                                <p className="text-xs text-[#7A231E] mt-1">{form.errors.published_at}</p>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#47505B] mb-1.5">
                                Author Designation (optional)
                            </label>
                            <input
                                type="text"
                                value={form.data.author_title}
                                onChange={(e) => form.setData('author_title', e.target.value)}
                                placeholder="e.g. Principal Digital Consultant"
                                className="w-full border border-[#D4D9D5] px-3.5 py-2.5 text-[14px] rounded-[2px]"
                            />
                        </div>

                        <div>
                            <label className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#47505B] mb-1.5">
                                Tags (comma-separated, max 10)
                            </label>
                            <input
                                type="text"
                                value={form.data.tags}
                                onChange={(e) => form.setData('tags', e.target.value)}
                                placeholder="Strategy, Laravel, Video ROI"
                                className="w-full border border-[#D4D9D5] px-3.5 py-2.5 text-[14px] rounded-[2px]"
                            />
                        </div>

                        <div>
                            <label className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#47505B] mb-1.5">
                                Featured Image (JPG, PNG, WebP)
                            </label>
                            <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                                onChange={(e) => form.setData('featured_image', e.target.files?.[0] || null)}
                                className="w-full border border-[#D4D9D5] px-3 py-2 text-[13px] rounded-[2px] bg-white"
                            />
                            {editing?.featured_image_path && (
                                <label className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] text-[#5B6470]">
                                    <input
                                        type="checkbox"
                                        checked={form.data.remove_featured_image}
                                        onChange={(e) => form.setData('remove_featured_image', e.target.checked)}
                                    />
                                    Remove current featured image
                                </label>
                            )}
                            {form.errors.featured_image && (
                                <p className="text-xs text-[#7A231E] mt-1">{form.errors.featured_image}</p>
                            )}
                        </div>
                    </div>

                    {/* Rich Text Editor + Live Preview */}
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#47505B]">
                                Article Content (Rich Markdown) *
                            </label>
                            <div className="flex items-center gap-1.5">
                                {!previewMode && (
                                    <div className="flex flex-wrap items-center gap-1 mr-2">
                                        {[
                                            { label: 'H2', action: () => insertSnippet('\n## ', '\n', 'Section Heading') },
                                            { label: 'H3', action: () => insertSnippet('\n### ', '\n', 'Subheading') },
                                            { label: 'Bold', action: () => insertSnippet('**', '**', 'bold text') },
                                            { label: 'Italic', action: () => insertSnippet('*', '*', 'emphasis') },
                                            { label: 'Quote', action: () => insertSnippet('\n> ', '\n', 'Key executive takeaway') },
                                            { label: 'List', action: () => insertSnippet('\n- ', '', 'List item') },
                                            { label: 'Link', action: () => insertSnippet('[', '](https://ndc-agency.co.uk)', 'anchor text') },
                                        ].map((btn) => (
                                            <button
                                                key={btn.label}
                                                type="button"
                                                onClick={btn.action}
                                                className="px-2 py-1 text-[11.5px] font-semibold bg-[#F7F8F6] border border-[#D4D9D5] text-[#0E1116] hover:bg-[#ECEEEB] rounded-[2px] cursor-pointer"
                                            >
                                                {btn.label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setPreviewMode((p) => !p)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1 text-[12px] font-semibold border border-[#12352C] text-[#12352C] rounded-[2px] hover:bg-[#12352C] hover:text-white transition-colors cursor-pointer"
                                >
                                    <Eye className="w-3.5 h-3.5" />
                                    {previewMode ? 'Edit Markdown' : 'Live Preview'}
                                </button>
                            </div>
                        </div>

                        {previewMode ? (
                            <div className="min-h-[260px] p-6 bg-[#F7F8F6] border border-[#D4D9D5] rounded-[2px]">
                                <Suspense fallback={<ArticlePreviewSkeleton />}>
                                    <RichContent content={form.data.content || '_Nothing written yet._'} />
                                </Suspense>
                            </div>
                        ) : (
                            <textarea
                                ref={contentRef}
                                rows={12}
                                value={form.data.content}
                                onChange={(e) => form.setData('content', e.target.value)}
                                placeholder="## Executive Context&#10;&#10;Write structured editorial analysis using headings, bullet points, quotes, and bold highlights..."
                                className="w-full border border-[#D4D9D5] px-4 py-3 text-[14px] font-mono leading-relaxed rounded-[2px]"
                                required
                            />
                        )}
                        {form.errors.content && <p className="text-xs text-[#7A231E] mt-1">{form.errors.content}</p>}
                    </div>

                    {/* SEO & Open Graph Fields */}
                    <div className="pt-4 border-t border-[#E3E6E2] space-y-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C6923A]">
                            Search Engine &amp; Open Graph Metadata
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[12px] font-semibold text-[#47505B] mb-1">
                                    SEO Title Override (optional)
                                </label>
                                <input
                                    type="text"
                                    value={form.data.seo_title}
                                    onChange={(e) => form.setData('seo_title', e.target.value)}
                                    className="w-full border border-[#D4D9D5] px-3 py-2 text-[13.5px] rounded-[2px]"
                                />
                            </div>
                            <div>
                                <label className="block text-[12px] font-semibold text-[#47505B] mb-1">
                                    Canonical URL Override (optional, https://...)
                                </label>
                                <input
                                    type="url"
                                    value={form.data.canonical_url}
                                    onChange={(e) => form.setData('canonical_url', e.target.value)}
                                    placeholder="Defaults to /insights/{slug}"
                                    className="w-full border border-[#D4D9D5] px-3 py-2 text-[13.5px] rounded-[2px]"
                                />
                                {form.errors.canonical_url && (
                                    <p className="text-xs text-[#7A231E] mt-1">{form.errors.canonical_url}</p>
                                )}
                            </div>
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-[#47505B] mb-1">
                                SEO Meta Description Override (optional)
                            </label>
                            <textarea
                                rows={2}
                                value={form.data.seo_description}
                                onChange={(e) => form.setData('seo_description', e.target.value)}
                                className="w-full border border-[#D4D9D5] px-3 py-2 text-[13.5px] rounded-[2px]"
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E3E6E2]">
                        <button
                            type="button"
                            onClick={closeForm}
                            className="px-4 py-2.5 border border-[#D4D9D5] text-[#47505B] text-[13px] font-semibold rounded-[2px] cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="ndc-press inline-flex items-center gap-2 px-5 py-2.5 bg-[#12352C] text-[#F7F8F6] text-[13px] font-semibold rounded-[2px] hover:bg-[#0D2821] cursor-pointer disabled:opacity-60"
                        >
                            <Save className="w-4 h-4" />
                            {editing ? 'Save Changes' : 'Create Article'}
                        </button>
                    </div>
                </form>
            )}

            {/* Search Bar */}
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    triggerSearch();
                }}
                className="flex items-center gap-2 max-w-md"
            >
                <div className="relative flex-1">
                    {isSearching ? (
                        <Loader2 className="w-4 h-4 text-[#12352C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none animate-spin" />
                    ) : (
                        <Search className="w-4 h-4 text-[#8C96A3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    )}
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by title, slug, or excerpt..."
                        className="w-full bg-white border border-[#D4D9D5] pl-9 pr-3 py-2 text-[13.5px] rounded-[2px]"
                    />
                </div>
                <button
                    type="submit"
                    className="px-4 py-2 bg-[#0E1116] text-white text-[13px] font-semibold rounded-[2px] cursor-pointer"
                >
                    Filter
                </button>
            </form>

            <ErrorBanner message={searchError} onRetry={retrySearch} onDismiss={clearSearchError} />

            {/* Articles List */}
            {isSearching ? (
                <ListRowsSkeleton rows={Math.min(5, Math.max(3, items.length || 4))} label="Loading editorial articles..." />
            ) : items.length === 0 ? (
                <EmptyState
                    icon={FileText}
                    title={
                        filters.search || (filters.status && filters.status !== 'all')
                            ? 'No articles match your current filters'
                            : filters.trashed
                              ? 'No archived articles'
                              : 'No editorial articles yet'
                    }
                    description={
                        filters.search || (filters.status && filters.status !== 'all')
                            ? 'Try adjusting or clearing your search query and status filter.'
                            : filters.trashed
                              ? 'Soft-deleted briefings appear here and can be restored with one click.'
                              : 'Create your first strategic briefing to populate the public Insights publication and XML sitemap.'
                    }
                    actionLabel={filters.search || (filters.status && filters.status !== 'all') ? 'Clear filters' : undefined}
                    onAction={
                        filters.search || (filters.status && filters.status !== 'all')
                            ? () => navigateFilters({ search: '', status: 'all', trashed: '' })
                            : undefined
                    }
                />
            ) : (
                <div className="bg-white border border-[#E3E6E2] divide-y divide-[#ECEEEB]">
                    {items.map((post) => {
                        const isLive =
                            !post.deleted_at &&
                            ((post.status === 'published' && (!post.published_at || new Date(post.published_at) <= new Date())) ||
                                (post.status === 'scheduled' && post.published_at && new Date(post.published_at) <= new Date()));
                        return (
                            <div key={post.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div className="space-y-1.5 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span
                                            className={`px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] border rounded-[2px] ${
                                                STATUS_BADGES[post.status] || STATUS_BADGES.draft
                                            }`}
                                        >
                                            {post.status}
                                        </span>
                                        {post.category && (
                                            <span className="text-[12px] font-medium text-[#12352C]">
                                                {post.category.name}
                                            </span>
                                        )}
                                        <span className="inline-flex items-center gap-1 text-[12px] text-[#5B6470]">
                                            <Clock className="w-3 h-3" />
                                            {post.reading_time_minutes || 1} min
                                        </span>
                                        {post.published_at && (
                                            <span className="inline-flex items-center gap-1 text-[12px] text-[#5B6470]">
                                                <Calendar className="w-3 h-3" />
                                                {new Date(post.published_at).toLocaleString('en-GB', {
                                                    dateStyle: 'medium',
                                                    timeStyle: 'short',
                                                })}
                                            </span>
                                        )}
                                    </div>

                                    <h3 className="font-display text-xl text-[#0E1116] truncate">{post.title}</h3>
                                    <p className="text-[13px] text-[#5B6470] line-clamp-1">
                                        /{post.slug} · Author: {post.author?.name || 'Unassigned'}
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                    {isLive && (
                                        <a
                                            href={`/insights/${post.slug}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#E3E6E2] text-[12.5px] font-medium text-[#12352C] hover:border-[#12352C] rounded-[2px]"
                                        >
                                            <ExternalLink className="w-3.5 h-3.5" />
                                            Live
                                        </a>
                                    )}
                                    {!filters.trashed && post.preview_url && (
                                        <a
                                            href={post.preview_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#E8D0A0] bg-[#FDF7EB] text-[12.5px] font-medium text-[#8F641D] hover:border-[#C6923A] rounded-[2px]"
                                        >
                                            <Eye className="w-3.5 h-3.5" />
                                            Preview
                                        </a>
                                    )}
                                    {filters.trashed ? (
                                        <button
                                            type="button"
                                            onClick={() => handleRestore(post)}
                                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#12352C] text-white text-[12.5px] font-semibold rounded-[2px] cursor-pointer"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" />
                                            Restore
                                        </button>
                                    ) : (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => openEdit(post)}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#E3E6E2] text-[12.5px] font-medium text-[#0E1116] hover:border-[#0E1116] rounded-[2px] cursor-pointer"
                                            >
                                                <PenLine className="w-3.5 h-3.5" />
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(post)}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#E5B8B4] text-[12.5px] font-medium text-[#7A231E] hover:bg-[#FDF4F3] rounded-[2px] cursor-pointer"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                                Archive
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Admin Pagination */}
            {posts?.last_page > 1 && (
                <div className="flex items-center justify-between pt-2">
                    <p className="text-[13px] text-[#5B6470]">
                        Page {posts.current_page} of {posts.last_page} ({posts.total} total)
                    </p>
                    <div className="flex items-center gap-2">
                        {posts.prev_page_url && (
                            <Link
                                href={posts.prev_page_url}
                                className="px-3.5 py-1.5 bg-white border border-[#E3E6E2] text-[13px] font-medium"
                            >
                                Previous
                            </Link>
                        )}
                        {posts.next_page_url && (
                            <Link
                                href={posts.next_page_url}
                                className="px-3.5 py-1.5 bg-white border border-[#E3E6E2] text-[13px] font-medium"
                            >
                                Next
                            </Link>
                        )}
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
