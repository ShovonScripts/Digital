import React, { useEffect, useState } from 'react';
import { ChevronDown, List } from 'lucide-react';

export default function TableOfContents({ headings = [], variant = 'desktop' }) {
    const [activeId, setActiveId] = useState(headings[0]?.id || '');
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        if (!headings.length || typeof IntersectionObserver === 'undefined') return;

        const elements = headings
            .map((h) => document.getElementById(h.id))
            .filter(Boolean);

        if (!elements.length) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                if (visible.length > 0 && visible[0].target.id) {
                    setActiveId(visible[0].target.id);
                }
            },
            { rootMargin: '-96px 0px -65% 0px', threshold: 0 }
        );

        elements.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [headings]);

    if (!Array.isArray(headings) || headings.length < 2) return null;

    if (variant === 'mobile') {
        return (
            <div className="no-print lg:hidden mb-8 bg-white border border-[#E3E6E2] rounded-[2px]">
                <button
                    type="button"
                    aria-expanded={mobileOpen}
                    onClick={() => setMobileOpen((v) => !v)}
                    className="w-full px-4 py-3 flex items-center justify-between text-[13px] font-semibold text-[#0E1116] cursor-pointer"
                >
                    <span className="inline-flex items-center gap-2">
                        <List className="w-4 h-4 text-[#C6923A]" />
                        On This Page ({headings.length})
                    </span>
                    <ChevronDown
                        className={`w-4 h-4 text-[#5B6470] transition-transform duration-200 ${mobileOpen ? 'rotate-180' : ''}`}
                    />
                </button>
                {mobileOpen && (
                    <nav aria-label="Article table of contents" className="px-4 pb-4 pt-1 border-t border-[#ECEEEB] space-y-1.5">
                        {headings.map((h) => (
                            <a
                                key={h.id}
                                href={`#${h.id}`}
                                onClick={() => setMobileOpen(false)}
                                className={`block text-[13px] leading-snug py-1 transition-colors ${
                                    h.level === 3 ? 'pl-4' : ''
                                } ${
                                    activeId === h.id
                                        ? 'text-[#12352C] font-semibold'
                                        : 'text-[#47505B] hover:text-[#0E1116]'
                                }`}
                            >
                                {h.text}
                            </a>
                        ))}
                    </nav>
                )}
            </div>
        );
    }

    return (
        <aside className="no-print hidden lg:block">
            <nav
                aria-label="Table of Contents"
                className="sticky top-28 border-l border-[#E3E6E2] pl-5 space-y-3"
            >
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5B6470]">
                    <List className="w-3.5 h-3.5 text-[#C6923A]" />
                    On This Page
                </p>
                <ul className="space-y-2">
                    {headings.map((h) => {
                        const isActive = activeId === h.id;
                        return (
                            <li key={h.id}>
                                <a
                                    href={`#${h.id}`}
                                    className={`block text-[13px] leading-snug transition-colors ${
                                        h.level === 3 ? 'pl-3' : ''
                                    } ${
                                        isActive
                                            ? 'text-[#12352C] font-semibold border-l-2 border-[#C6923A] -ml-[21px] pl-[19px]'
                                            : 'text-[#5B6470] hover:text-[#0E1116]'
                                    }`}
                                >
                                    {h.text}
                                </a>
                            </li>
                        );
                    })}
                </ul>
            </nav>
        </aside>
    );
}
