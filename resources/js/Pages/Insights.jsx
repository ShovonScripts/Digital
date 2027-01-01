import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, BookOpen, Clock, Loader2, Search, Tag, X } from 'lucide-react';
import SiteLayout from '../Components/SiteLayout';
import OptimizedImage from '../Components/OptimizedImage';
import NewsletterSignup from '../Components/NewsletterSignup';
import Breadcrumbs from '../Components/Breadcrumbs';
import { InsightCardsSkeleton } from '../Components/Skeletons';
import { ErrorBanner } from '../Components/AsyncState';
import { useDebouncedSearch } from '../hooks/useDebouncedSearch';

function formatDate(dateString) {
    if (!dateString) return '';
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function Insights({ posts, categories = [], availableTags = [], filters = {} }) {
    const { props } = usePage();
    const site = props.site || {};
    const flash = props.flash || {};
    const seoTitle = site.seo_insights_title || 'Executive Insights & Briefings | Nasir Digital Consultancy (NDC)';
    const eyebrow = site.insights_hero_eyebrow || 'NDC Editorial & Advisory Briefings';
    const headline =
        site.insights_hero_title || 'Executive insights on strategy, creative production & digital scale.';
    const subcopy =
        site.insights_hero_subtitle ||
        'Practical frameworks written by our consultants, designers, editors, and software architects — built for decision-makers modernizing commercial operations.';
    const emptyTitle = site.insights_empty_title || 'Editorial briefings are being prepared';
    const emptySubtitle =
        site.insights_empty_subtitle ||
        'Our senior consultants and studio leads publish verified technical and commercial guidance here as briefings complete editorial review.';
    const items = posts?.data || [];
    const hasFilters = Boolean(filters.search || filters.category || filters.tag);

    const { search, setSearch, isSearching, searchError, retrySearch, clearSearchError, triggerSearch, triggerFilter } = useDebouncedSearch({
        endpoint: '/insights',
        initialSearch: filters.search || '',
        only: ['posts', 'filters'],
        delay: 350,
        getParams: (normalizedSearch, overrides = {}) => ({
            search: normalizedSearch,
            category: overrides.category !== undefined ? overrides.category : filters.category || '',
            tag: overrides.tag !== undefined ? overrides.tag : filters.tag || '',
        }),
    });

    const applyFilters = (next = {}) => {
        triggerFilter(next);
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        triggerSearch();
    };

    const resetFilters = () => {
        triggerFilter({ search: '', category: '', tag: '' });
    };

    return (
        <SiteLayout headerTone="dark">
            <Head title={seoTitle} />

            {/* Hero */}
            <section className="bg-obsidian text-[#F7F8F6] border-b border-white/10">
                <div className="ndc-container py-20 md:py-28">
                    <div className="max-w-3xl space-y-6">
                        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Insights' }]} tone="dark" />
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brass">
                            {eyebrow}
                        </p>
                        <h1 className="font-display text-4xl sm:text-5xl md:text-[56px] leading-[1.06] tracking-[-0.02em] text-[#F7F8F6]">
                            {headline}
                        </h1>
                        <p className="text-[16px] md:text-[17px] text-[#A1AAB5] leading-relaxed max-w-2xl">
                            {subcopy}
                        </p>
                    </div>

                    {/* Search & Category Controls */}
                    <div className="mt-10 pt-8 border-t border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => applyFilters({ category: '' })}
                                className={`ndc-press px-3.5 py-2 rounded-[2px] text-[13px] font-medium border transition-colors cursor-pointer ${
                                    !filters.category
                                        ? 'bg-[#C6923A] text-[#0E1116] border-[#C6923A]'
                                        : 'border-white/15 text-[#D1D7DF] hover:border-white/35 hover:text-white'
                                }`}
                            >
                                All Briefings
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => applyFilters({ category: cat.slug })}
                                    className={`ndc-press px-3.5 py-2 rounded-[2px] text-[13px] font-medium border transition-colors cursor-pointer ${
                                        filters.category === cat.slug
                                            ? 'bg-[#C6923A] text-[#0E1116] border-[#C6923A]'
                                            : 'border-white/15 text-[#D1D7DF] hover:border-white/35 hover:text-white'
                                    }`}
                                >
                                    {cat.name}
                                    {cat.posts_count > 0 && (
                                        <span className="ml-1.5 opacity-75">({cat.posts_count})</span>
                                    )}
                                </button>
                            ))}
                        </div>

                        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full lg:w-80">
                            <div className="relative flex-1">
                                {isSearching ? (
                                    <Loader2 className="w-4 h-4 text-[#C6923A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none animate-spin" />
                                ) : (
                                    <Search className="w-4 h-4 text-[#8C96A3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                )}
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search insights..."
                                    aria-label="Search insights"
                                    className="w-full bg-white/5 border border-white/15 text-[#F7F8F6] placeholder-[#8C96A3] pl-9 pr-3 py-2 rounded-[2px] text-[14px] focus:outline-none focus:border-[#C6923A]"
                                />
                            </div>
                            <button
                                type="submit"
                                className="ndc-press px-4 py-2 bg-[#12352C] border border-white/15 text-[#F7F8F6] rounded-[2px] text-[13px] font-semibold hover:bg-[#19483C] cursor-pointer"
                            >
                                Search
                            </button>
                        </form>
                    </div>
                </div>
            </section>

            {/* Articles Feed */}
            <section className="py-16 md:py-24">
                <div className="ndc-container">
                    {flash.success && (
                        <div role="status" className="mb-8 bg-[#EDF5F1] border border-[#B7D4C6] text-[#12352C] px-5 py-3.5 text-[14px] font-medium">
                            {flash.success}
                        </div>
                    )}
                    {flash.error && (
                        <div role="alert" className="mb-8 bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-5 py-3.5 text-[14px] font-medium">
                            {flash.error}
                        </div>
                    )}
                    {availableTags.length > 0 && (
                        <div className="mb-8 flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5B6470] mr-1">
                                <Tag className="w-3.5 h-3.5 text-[#C6923A]" />
                                Topics:
                            </span>
                            {availableTags.map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => applyFilters({ tag: filters.tag === t ? '' : t })}
                                    className={`px-2.5 py-1 rounded-[2px] text-[12px] font-medium border transition-colors cursor-pointer ${
                                        filters.tag === t
                                            ? 'bg-[#12352C] text-[#F7F8F6] border-[#12352C]'
                                            : 'bg-white border-[#E3E6E2] text-[#47505B] hover:border-[#0E1116]'
                                    }`}
                                >
                                    #{t}
                                </button>
                            ))}
                        </div>
                    )}

                    {hasFilters && (
                        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E3E6E2] px-4 py-3">
                            <p className="text-[13.5px] text-[#47505B]">
                                Showing filtered insights
                                {filters.category ? ` in "${filters.category}"` : ''}
                                {filters.tag ? ` tagged #${filters.tag}` : ''}
                                {filters.search ? ` matching "${filters.search}"` : ''}
                                {' '}({posts?.total ?? items.length} found)
                            </p>
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#12352C] hover:underline cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                                Clear filters
                            </button>
                        </div>
                    )}

                    {searchError && (
                        <div className="mb-8">
                            <ErrorBanner
                                message={searchError}
                                onRetry={retrySearch}
                                onDismiss={clearSearchError}
                            />
                        </div>
                    )}

                    {isSearching ? (
                        <InsightCardsSkeleton count={Math.min(6, Math.max(3, items.length || 6))} />
                    ) : items.length === 0 ? (
                        <div className="bg-white border border-[#E3E6E2] p-12 md:p-16 text-center max-w-2xl mx-auto space-y-5">
                            <div className="w-12 h-12 mx-auto rounded-[2px] bg-[#12352C]/10 text-[#12352C] flex items-center justify-center">
                                <BookOpen className="w-5 h-5" />
                            </div>
                            <h2 className="font-display text-2xl md:text-3xl text-[#0E1116]">
                                {hasFilters
                                    ? 'No briefings match your current filters'
                                    : emptyTitle}
                            </h2>
                            <p className="text-[15px] text-[#47505B] leading-relaxed">
                                {hasFilters
                                    ? 'Try clearing your search query or selecting another practice area.'
                                    : emptySubtitle}
                            </p>
                            <div className="pt-2 flex flex-wrap justify-center gap-3">
                                {hasFilters ? (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="ndc-press px-5 py-2.5 bg-[#12352C] text-[#F7F8F6] rounded-[2px] text-[14px] font-semibold cursor-pointer"
                                    >
                                        View All Insights
                                    </button>
                                ) : (
                                    <>
                                        <Link
                                            href="/work"
                                            className="ndc-press inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#12352C] text-[#F7F8F6] rounded-[2px] text-[14px] font-semibold"
                                        >
                                            Explore Case Blueprints
                                            <ArrowUpRight className="w-4 h-4" />
                                        </Link>
                                        <Link
                                            href="/audit"
                                            className="ndc-press inline-flex items-center gap-1.5 px-5 py-2.5 border border-[#0E1116] text-[#0E1116] rounded-[2px] text-[14px] font-semibold hover:bg-[#0E1116] hover:text-white transition-colors"
                                        >
                                            Book Strategy Audit
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                                {items.map((post) => (
                                    <article
                                        key={post.id}
                                        className="group bg-white border border-[#E3E6E2] flex flex-col overflow-hidden transition-colors hover:border-[#0E1116]/35"
                                    >
                                        <Link href={`/insights/${post.slug}`} prefetch className="block aspect-[16/10] bg-[#0E1116] overflow-hidden relative">
                                            {post.featured_image_path ? (
                                                <OptimizedImage
                                                    src={post.featured_image_path}
                                                    alt={post.title}
                                                    width="1200"
                                                    height="750"
                                                    sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                                                    placeholder
                                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                                />
                                            ) : (
                                                <div className="w-full h-full p-6 flex flex-col justify-between bg-gradient-to-br from-[#0E1116] via-[#122620] to-[#12352C]">
                                                    <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C6923A]">
                                                        {post.category?.name || 'NDC Briefing'}
                                                    </span>
                                                    <p className="font-display text-xl text-[#F7F8F6]/90 line-clamp-3 leading-snug">
                                                        {post.title}
                                                    </p>
                                                </div>
                                            )}
                                        </Link>

                                        <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                                            <div className="space-y-3">
                                                <div className="flex flex-wrap items-center gap-2.5 text-[11.5px] text-[#5B6470]">
                                                    {post.category && (
                                                        <span className="font-semibold uppercase tracking-[0.1em] text-[#12352C]">
                                                            {post.category.name}
                                                        </span>
                                                    )}
                                                    <span aria-hidden="true">·</span>
                                                    <span>{formatDate(post.published_at || post.created_at)}</span>
                                                    <span aria-hidden="true">·</span>
                                                    <span className="inline-flex items-center gap-1">
                                                        <Clock className="w-3 h-3 text-[#C6923A]" />
                                                        {post.reading_time_minutes || 1} min read
                                                    </span>
                                                </div>

                                                <h2 className="font-display text-2xl text-[#0E1116] leading-snug group-hover:text-[#12352C] transition-colors">
                                                    <Link href={`/insights/${post.slug}`} prefetch>{post.title}</Link>
                                                </h2>

                                                <p className="text-[14.5px] text-[#47505B] leading-relaxed line-clamp-3">
                                                    {post.excerpt}
                                                </p>
                                            </div>

                                            <div className="pt-4 border-t border-[#ECEEEB] flex items-center justify-between gap-3">
                                                <span className="text-[12.5px] text-[#5B6470] truncate">
                                                    By {post.author?.name || 'NDC Editorial Desk'}
                                                </span>
                                                <Link
                                                    href={`/insights/${post.slug}`}
                                                    prefetch
                                                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#12352C] group-hover:text-[#C6923A] transition-colors shrink-0"
                                                >
                                                    Read Brief
                                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                                </Link>
                                            </div>
                                        </div>
                                    </article>
                                ))}
                            </div>

                            {/* Pagination */}
                            {posts?.last_page > 1 && (
                                <nav aria-label="Insights Pagination" className="mt-12 flex items-center justify-center gap-2">
                                    {posts.prev_page_url ? (
                                        <Link
                                            href={posts.prev_page_url}
                                            className="px-4 py-2 bg-white border border-[#E3E6E2] text-[13px] font-medium text-[#0E1116] hover:border-[#0E1116]"
                                        >
                                            Previous
                                        </Link>
                                    ) : (
                                        <span className="px-4 py-2 bg-[#ECEEEB] text-[13px] text-[#8C96A3]">Previous</span>
                                    )}
                                    <span className="px-4 py-2 text-[13px] text-[#47505B]">
                                        Page {posts.current_page} of {posts.last_page}
                                    </span>
                                    {posts.next_page_url ? (
                                        <Link
                                            href={posts.next_page_url}
                                            className="px-4 py-2 bg-white border border-[#E3E6E2] text-[13px] font-medium text-[#0E1116] hover:border-[#0E1116]"
                                        >
                                            Next
                                        </Link>
                                    ) : (
                                        <span className="px-4 py-2 bg-[#ECEEEB] text-[13px] text-[#8C96A3]">Next</span>
                                    )}
                                </nav>
                            )}
                        </>
                    )}

                    <div className="mt-16">
                        <NewsletterSignup sourcePath="/insights" />
                    </div>
                </div>
            </section>
        </SiteLayout>
    );
}
