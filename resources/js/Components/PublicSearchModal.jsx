import React, { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { ArrowRight, Compass, Loader2, Search, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';

const QUICK_LINKS = [
    { type: 'Page', title: 'Capabilities', subtitle: 'All five integrated disciplines', href: '/capabilities' },
    { type: 'Page', title: 'Selected Work', subtitle: 'Case blueprints & deliverables', href: '/work' },
    { type: 'Page', title: 'Executive Insights', subtitle: 'Briefings, strategy & engineering notes', href: '/insights' },
    { type: 'Page', title: 'Operating Process', subtitle: 'How engagements move from audit to scale', href: '/process' },
    { type: 'Page', title: 'About & FAQs', subtitle: 'UK governance, compliance & answers', href: '/about' },
    { type: 'Action', title: 'Book Strategy Audit', subtitle: 'Start a 3-step diagnostic brief', href: '/audit' },
];

export default function PublicSearchModal({ open, onClose }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [activeIdx, setActiveIdx] = useState(0);
    const inputRef = useRef(null);

    const containerRef = useFocusTrap(open, {
        onEscape: onClose,
        initialFocusRef: inputRef,
    });

    useEffect(() => {
        if (!open) {
            setQuery('');
            setResults([]);
            setActiveIdx(0);
        }
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setResults([]);
            setLoading(false);
            setActiveIdx(0);
            return;
        }

        const controller = new AbortController();
        const timer = setTimeout(async () => {
            setLoading(true);
            try {
                const res = await fetch(`/search?q=${encodeURIComponent(trimmed)}`, {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });
                if (res.ok) {
                    const data = await res.json();
                    setResults(Array.isArray(data.results) ? data.results : []);
                    setActiveIdx(0);
                }
            } catch {
                // ignore aborted or transient network failures
            } finally {
                setLoading(false);
            }
        }, 220);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query, open]);

    const items = useMemo(() => {
        if (query.trim().length >= 2) return results;
        return QUICK_LINKS;
    }, [query, results]);

    if (!open) return null;

    const go = (href) => {
        onClose();
        router.visit(href);
    };

    const handleInputKey = (e) => {
        if (items.length === 0) return;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIdx((i) => (i + 1) % items.length);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIdx((i) => (i - 1 + items.length) % items.length);
        } else if (e.key === 'Enter' && items[activeIdx]) {
            e.preventDefault();
            go(items[activeIdx].href);
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Search Website"
            className="no-print fixed inset-0 z-[100] bg-[#0E1116]/75 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-4"
            onClick={onClose}
        >
            <div
                ref={containerRef}
                className="ndc-modal-enter w-full max-w-xl bg-white border border-[#E3E6E2] shadow-2xl rounded-[2px] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center gap-3 px-4 border-b border-[#E3E6E2]">
                    {loading ? (
                        <Loader2 className="w-4 h-4 text-[#C6923A] animate-spin shrink-0" />
                    ) : (
                        <Search className="w-4 h-4 text-[#5B6470] shrink-0" />
                    )}
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={handleInputKey}
                        placeholder="Search capabilities, case blueprints, insights, FAQs..."
                        className="w-full h-14 text-[14.5px] text-[#0E1116] focus:outline-none"
                    />
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close search"
                        className="p-1.5 text-[#5B6470] hover:text-[#0E1116] cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="max-h-[58vh] overflow-y-auto p-2">
                    <p className="px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#5B6470] flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5 text-[#C6923A]" />
                        {query.trim().length >= 2 ? `Search Results (${results.length})` : 'Quick Navigation'}
                    </p>

                    {query.trim().length >= 2 && !loading && results.length === 0 ? (
                        <div className="px-3 py-8 text-center space-y-2">
                            <p className="text-[14px] font-medium text-[#0E1116]">No matches found for "{query.trim()}"</p>
                            <p className="text-[12.5px] text-[#5B6470]">
                                Try keywords like <span className="font-medium">strategy</span>,{' '}
                                <span className="font-medium">video</span>, or <span className="font-medium">branding</span>.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-0.5">
                            {items.map((item, idx) => {
                                const active = idx === activeIdx;
                                return (
                                    <button
                                        key={`${item.type}-${item.href}-${idx}`}
                                        type="button"
                                        onMouseEnter={() => setActiveIdx(idx)}
                                        onClick={() => go(item.href)}
                                        className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-3 rounded-[2px] cursor-pointer transition-colors ${
                                            active ? 'bg-[#F7F8F6] border-l-2 border-[#C6923A]' : 'hover:bg-[#F7F8F6]'
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <p className="text-[13.5px] font-semibold text-[#0E1116] truncate">
                                                {item.title}
                                            </p>
                                            <p className="text-[12px] text-[#5B6470] truncate">
                                                <span className="font-medium text-[#12352C]">{item.type}</span> · {item.subtitle}
                                            </p>
                                        </div>
                                        <ArrowRight className="w-3.5 h-3.5 text-[#C6923A] shrink-0" />
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="px-4 py-2 bg-[#F7F8F6] border-t border-[#E3E6E2] flex items-center justify-between text-[11px] text-[#5B6470]">
                    <span>Use ↑ ↓ to navigate · Enter to open</span>
                    <span>Esc to close</span>
                </div>
            </div>
        </div>
    );
}
