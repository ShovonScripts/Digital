import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowUpRight, Calendar, Clock, Tag, User } from 'lucide-react';
import SiteLayout from '../Components/SiteLayout';
import OptimizedImage from '../Components/OptimizedImage';
import RichContent from '../Components/RichContent';
import NewsletterSignup from '../Components/NewsletterSignup';

function formatDate(dateString) {
    if (!dateString) return '';
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function InsightShow({ post, related = [], isPreview = false, previewExpiresAt = null }) {
    const { props } = usePage();
    const site = props.site || {};
    const flash = props.flash || {};
    const tags = Array.isArray(post.tags) ? post.tags : [];

    return (
        <SiteLayout headerTone="light">
            <Head title={isPreview ? `[PREVIEW] ${post.title}` : (post.seo_title || `${post.title} | NDC Insights`)} />

            {isPreview && (
                <div className="bg-[#FFF5E6] border-b border-[#E8D0A0] text-[#734A08] px-6 py-3 text-center text-[13px] font-medium">
                    Draft Preview — Not publicly indexed. {previewExpiresAt ? `Link expires ${previewExpiresAt}.` : ''}
                </div>
            )}

            <article className="py-12 md:py-20">
                <div className="ndc-container max-w-4xl">
                    {flash.success && (
                        <div role="status" className="mb-6 bg-[#EDF5F1] border border-[#B7D4C6] text-[#12352C] px-4 py-3 text-[14px]">
                            {flash.success}
                        </div>
                    )}
                    {/* Breadcrumb */}
                    <div className="mb-8 flex flex-wrap items-center gap-2 text-[13px] text-[#5B6470]">
                        <Link
                            href="/insights"
                            className="inline-flex items-center gap-1.5 font-medium text-[#12352C] hover:underline"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            All Insights
                        </Link>
                        {post.category && (
                            <>
                                <span>/</span>
                                <Link
                                    href={`/insights?category=${encodeURIComponent(post.category.slug)}`}
                                    className="hover:text-[#0E1116]"
                                >
                                    {post.category.name}
                                </Link>
                            </>
                        )}
                    </div>

                    {/* Header */}
                    <header className="space-y-6 pb-8 border-b border-[#E3E6E2]">
                        <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#5B6470]">
                            {post.category && (
                                <span className="px-2.5 py-1 bg-[#12352C]/10 text-[#12352C] font-semibold uppercase tracking-[0.12em] rounded-[2px]">
                                    {post.category.name}
                                </span>
                            )}
                            <span className="inline-flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-[#C6923A]" />
                                {formatDate(post.published_at || post.created_at)}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-[#C6923A]" />
                                {post.reading_time_minutes || 1} min read
                            </span>
                        </div>

                        <h1 className="font-display text-3xl sm:text-4xl md:text-[48px] leading-[1.09] tracking-[-0.02em] text-[#0E1116]">
                            {post.title}
                        </h1>

                        <p className="text-[17px] md:text-[18.5px] leading-relaxed text-[#47505B]">
                            {post.excerpt}
                        </p>

                        <div className="pt-2 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-[2px] bg-[#0E1116] text-[#C6923A] flex items-center justify-center shrink-0">
                                <User className="w-4 h-4" />
                            </div>
                            <div>
                                <p className="text-[14px] font-semibold text-[#0E1116]">
                                    {post.author?.name || 'NDC Editorial Desk'}
                                </p>
                                <p className="text-[12.5px] text-[#5B6470]">
                                    {post.author_title || 'Nasir Digital Consultancy (NDC)'}
                                </p>
                            </div>
                        </div>
                    </header>

                    {/* Featured Image */}
                    {post.featured_image_path && (
                        <figure className="my-10 bg-[#0E1116] border border-[#E3E6E2] overflow-hidden">
                            <OptimizedImage
                                src={post.featured_image_path}
                                alt={post.title}
                                width="1400"
                                height="788"
                                sizes="(min-width: 1024px) 896px, 100vw"
                                responsiveWidths={post.featured_image_variants}
                                priority
                                pictureClassName="block w-full"
                                className="w-full max-h-[520px] object-cover"
                            />
                        </figure>
                    )}

                    {/* Body */}
                    <div className="max-w-3xl mt-10">
                        <RichContent content={post.content} />
                    </div>

                    {/* Tags */}
                    {tags.length > 0 && (
                        <div className="mt-12 pt-7 border-t border-[#E3E6E2] flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5B6470] mr-1">
                                <Tag className="w-3.5 h-3.5 text-[#C6923A]" />
                                Topics:
                            </span>
                            {tags.map((t) => (
                                <Link
                                    key={t}
                                    href={`/insights?tag=${encodeURIComponent(t)}`}
                                    className="px-3 py-1 bg-white border border-[#E3E6E2] text-[12.5px] text-[#47505B] hover:border-[#12352C] hover:text-[#12352C] transition-colors"
                                >
                                    #{t}
                                </Link>
                            ))}
                        </div>
                    )}

                    {/* Strategy Audit Callout */}
                    <div className="mt-14 bg-obsidian text-[#F7F8F6] p-8 md:p-10 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="space-y-2 max-w-xl">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brass">
                                {site.insights_callout_eyebrow || 'Executive Strategy Audit'}
                            </p>
                            <h2 className="font-display text-2xl md:text-3xl leading-snug">
                                {site.insights_callout_title || 'Want a senior diagnosis tailored to your commercial roadmap?'}
                            </h2>
                            <p className="text-[14.5px] text-[#A1AAB5]">
                                {site.insights_callout_subtitle || 'Speak directly with our consultancy team covering strategy, video, brand systems, engineering, and acquisition.'}
                            </p>
                        </div>
                        <Link
                            href="/audit"
                            className="ndc-press inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-brass text-obsidian font-semibold text-[14px] rounded-[2px] shrink-0"
                        >
                            {site.hero_cta_label || 'Book Strategy Audit'}
                            <ArrowUpRight className="w-4 h-4" />
                        </Link>
                    </div>

                    {!isPreview && (
                        <div className="mt-10">
                            <NewsletterSignup sourcePath={`/insights/${post.slug}`} />
                        </div>
                    )}
                </div>
            </article>

            {/* Related Articles */}
            {related.length > 0 && (
                <section className="py-16 bg-white border-t border-[#E3E6E2]">
                    <div className="ndc-container">
                        <div className="flex items-end justify-between gap-4 mb-10">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C6923A]">
                                    Continue Reading
                                </p>
                                <h2 className="font-display text-3xl text-[#0E1116] mt-1">
                                    Related Briefings
                                </h2>
                            </div>
                            <Link
                                href="/insights"
                                className="text-[13.5px] font-semibold text-[#12352C] hover:underline"
                            >
                                View All Insights
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {related.map((item) => (
                                <article
                                    key={item.id}
                                    className="bg-[#F7F8F6] border border-[#E3E6E2] p-6 flex flex-col justify-between gap-4 hover:border-[#0E1116]/35 transition-colors"
                                >
                                    <div className="space-y-2.5">
                                        <div className="flex items-center gap-2 text-[11px] text-[#5B6470]">
                                            {item.category && (
                                                <span className="font-semibold uppercase tracking-[0.1em] text-[#12352C]">
                                                    {item.category.name}
                                                </span>
                                            )}
                                            <span>·</span>
                                            <span>{item.reading_time_minutes || 1} min read</span>
                                        </div>
                                        <h3 className="font-display text-xl text-[#0E1116] leading-snug">
                                            <Link href={`/insights/${item.slug}`} prefetch className="hover:text-[#12352C]">
                                                {item.title}
                                            </Link>
                                        </h3>
                                        <p className="text-[14px] text-[#47505B] line-clamp-2">
                                            {item.excerpt}
                                        </p>
                                    </div>
                                    <Link
                                        href={`/insights/${item.slug}`}
                                        className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#12352C]"
                                    >
                                        Read Brief
                                        <ArrowUpRight className="w-3.5 h-3.5" />
                                    </Link>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>
            )}
        </SiteLayout>
    );
}
