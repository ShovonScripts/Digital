import React, { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { ArrowRight, Loader2, Search, X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

export default function CommandPalette({ open, onClose, navItems = [] }) {
    const [query, setQuery] = useState('');
    const [remoteResults, setRemoteResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const inputRef = useRef(null);
    const trapRef = useFocusTrap(open, {
        onEscape: onClose,
        initialFocusRef: inputRef,
    });

    useEffect(() => {
        if (!open) {
            setQuery('');
            setRemoteResults([]);
        }
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setRemoteResults([]);
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        const timer = setTimeout(async () => {
            setLoading(true);
            try {
                const res = await fetch(`/admin/quick-search?q=${encodeURIComponent(trimmed)}`, {
                    headers: { Accept: 'application/json' },
                    credentials: 'same-origin',
                    signal: controller.signal,
                });
                if (res.ok) {
                    const data = await res.json();
                    setRemoteResults(Array.isArray(data.results) ? data.results : []);
                }
            } catch {
                // ignore aborted/failed searches
            } finally {
                setLoading(false);
            }
        }, 220);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query, open]);

    const filteredPages = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return navItems;
        return navItems.filter((item) => item.label.toLowerCase().includes(q) || item.href.toLowerCase().includes(q));
    }, [query, navItems]);

    if (!open) return null;

    const go = (href) => {
        onClose();
        router.visit(href);
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Quick Search Command Palette"
            className="fixed inset-0 z-[100] bg-[#0E1116]/70 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4"
            onClick={onClose}
        >
            <div
                ref={trapRef}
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
                        placeholder="Jump to page or search leads, clients, proposals, posts..."
                        className="w-full h-13 text-[14px] text-[#0E1116] focus:outline-none"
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

                <div className="max-h-[58vh] overflow-y-auto divide-y divide-[#ECEEEB]">
                    {remoteResults.length > 0 && (
                        <div className="p-2">
                            <p className="px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#5B6470]">
                                Matching Records
                            </p>
                            {remoteResults.map((res, idx) => (
                                <button
                                    key={`${res.type}-${idx}`}
                                    type="button"
                                    onClick={() => go(res.href)}
                                    className="w-full text-left px-3 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F7F8F6] rounded-[2px] cursor-pointer"
                                >
                                    <div className="min-w-0">
                                        <p className="text-[13.5px] font-medium text-[#0E1116] truncate">{res.title}</p>
                                        <p className="text-[11.5px] text-[#5B6470] truncate">
                                            {res.type} · {res.subtitle}
                                        </p>
                                    </div>
                                    <ArrowRight className="w-3.5 h-3.5 text-[#C6923A] shrink-0" />
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="p-2">
                        <p className="px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#5B6470]">
                            Admin Sections
                        </p>
                        {filteredPages.length === 0 ? (
                            <p className="px-3 py-4 text-[13px] text-[#5B6470]">No matching sections found.</p>
                        ) : (
                            filteredPages.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <button
                                        key={item.href}
                                        type="button"
                                        onClick={() => go(item.href)}
                                        className="w-full text-left px-3 py-2 flex items-center justify-between gap-3 hover:bg-[#F7F8F6] rounded-[2px] cursor-pointer"
                                    >
                                        <span className="inline-flex items-center gap-2.5 text-[13.5px] text-[#0E1116]">
                                            {Icon && <Icon className="w-4 h-4 text-[#12352C]" />}
                                            {item.label}
                                        </span>
                                        <span className="font-mono text-[11px] text-[#8C96A3]">{item.href}</span>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>

                <div className="px-4 py-2 bg-[#F7F8F6] border-t border-[#E3E6E2] flex items-center justify-between text-[11px] text-[#5B6470]">
                    <span>RBAC-filtered results for your role</span>
                    <span>Press Esc to close</span>
                </div>
            </div>
        </div>
    );
}
