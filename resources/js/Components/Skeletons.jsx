import React from 'react';

export function InsightCardsSkeleton({ count = 6 }) {
    return (
        <div
            role="status"
            aria-busy="true"
            aria-live="polite"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
        >
            <span className="sr-only">Loading insights...</span>
            {Array.from({ length: count }).map((_, idx) => (
                <div
                    key={idx}
                    aria-hidden="true"
                    className="bg-white border border-[#E3E6E2] flex flex-col overflow-hidden"
                >
                    <div className="aspect-[16/10] w-full ndc-skeleton" />
                    <div className="p-6 flex flex-col flex-1 justify-between space-y-5">
                        <div className="space-y-3">
                            <div className="flex items-center gap-2">
                                <div className="h-3 w-20 ndc-skeleton rounded-[2px]" />
                                <div className="h-3 w-16 ndc-skeleton rounded-[2px]" />
                            </div>
                            <div className="h-6 w-11/12 ndc-skeleton rounded-[2px]" />
                            <div className="h-6 w-3/4 ndc-skeleton rounded-[2px]" />
                            <div className="space-y-2 pt-1">
                                <div className="h-3.5 w-full ndc-skeleton rounded-[2px]" />
                                <div className="h-3.5 w-5/6 ndc-skeleton rounded-[2px]" />
                            </div>
                        </div>
                        <div className="pt-4 border-t border-[#ECEEEB] flex items-center justify-between">
                            <div className="h-3 w-28 ndc-skeleton rounded-[2px]" />
                            <div className="h-3.5 w-20 ndc-skeleton rounded-[2px]" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

export function ListRowsSkeleton({ rows = 4, separated = false, showActions = true, label = 'Loading records...' }) {
    return (
        <div
            role="status"
            aria-busy="true"
            aria-live="polite"
            className={separated ? 'space-y-4' : 'bg-white border border-[#E3E6E2] divide-y divide-[#ECEEEB]'}
        >
            <span className="sr-only">{label}</span>
            {Array.from({ length: rows }).map((_, idx) => (
                <div
                    key={idx}
                    aria-hidden="true"
                    className={`p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                        separated ? 'bg-white border border-[#E3E6E2]' : ''
                    }`}
                >
                    <div className="space-y-2.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="h-4 w-24 ndc-skeleton rounded-[2px]" />
                            <div className="h-5 w-16 ndc-skeleton rounded-[2px]" />
                            <div className="h-3.5 w-20 ndc-skeleton rounded-[2px]" />
                        </div>
                        <div className="h-6 w-2/3 max-w-md ndc-skeleton rounded-[2px]" />
                        <div className="h-3.5 w-1/2 max-w-sm ndc-skeleton rounded-[2px]" />
                    </div>
                    {showActions && (
                        <div className="flex items-center gap-2 shrink-0">
                            <div className="h-9 w-20 ndc-skeleton rounded-[2px]" />
                            <div className="h-9 w-28 ndc-skeleton rounded-[2px]" />
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

export function TableRowsSkeleton({ rows = 5, columns = 5 }) {
    return (
        <>
            {Array.from({ length: rows }).map((_, rowIdx) => (
                <tr key={rowIdx} aria-hidden="true">
                    {Array.from({ length: columns }).map((__, colIdx) => (
                        <td
                            key={colIdx}
                            className={`py-4 px-4 ${colIdx === columns - 1 ? 'text-right' : ''}`}
                        >
                            {colIdx === 0 ? (
                                <div className="space-y-1.5">
                                    <div className="h-4 w-32 ndc-skeleton rounded-[2px]" />
                                    <div className="h-3 w-44 ndc-skeleton rounded-[2px]" />
                                </div>
                            ) : colIdx === columns - 1 ? (
                                <div className="flex justify-end gap-1.5">
                                    <div className="h-8 w-14 ndc-skeleton rounded-[2px]" />
                                    <div className="h-8 w-16 ndc-skeleton rounded-[2px]" />
                                    <div className="h-8 w-20 ndc-skeleton rounded-[2px]" />
                                </div>
                            ) : (
                                <div className="h-4 w-24 ndc-skeleton rounded-[2px]" />
                            )}
                        </td>
                    ))}
                </tr>
            ))}
        </>
    );
}

export function ArticlePreviewSkeleton() {
    return (
        <div role="status" aria-busy="true" aria-live="polite" className="space-y-4">
            <span className="sr-only">Loading markdown preview...</span>
            <div aria-hidden="true" className="h-7 w-2/5 ndc-skeleton rounded-[2px]" />
            <div aria-hidden="true" className="space-y-2.5">
                <div className="h-4 w-full ndc-skeleton rounded-[2px]" />
                <div className="h-4 w-11/12 ndc-skeleton rounded-[2px]" />
                <div className="h-4 w-4/5 ndc-skeleton rounded-[2px]" />
            </div>
            <div aria-hidden="true" className="h-5 w-1/3 ndc-skeleton rounded-[2px] mt-4" />
            <div aria-hidden="true" className="space-y-2.5">
                <div className="h-4 w-full ndc-skeleton rounded-[2px]" />
                <div className="h-4 w-3/4 ndc-skeleton rounded-[2px]" />
            </div>
        </div>
    );
}

export function ModalSkeleton({ variant = 'form', label = 'Loading dialog...' }) {
    if (variant === 'video') {
        return (
            <div
                role="status"
                aria-busy="true"
                aria-live="polite"
                className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0E1116]/88 backdrop-blur-md p-4 md:p-8"
            >
                <span className="sr-only">{label}</span>
                <div className="w-full max-w-4xl bg-[#0E1116] border border-white/15 rounded-[3px] overflow-hidden shadow-2xl">
                    <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
                        <div className="h-5 w-56 ndc-skeleton-dark rounded-[2px]" />
                        <div className="h-8 w-8 ndc-skeleton-dark rounded-[2px]" />
                    </div>
                    <div className="aspect-video w-full ndc-skeleton-dark" />
                </div>
            </div>
        );
    }

    const widthClass = variant === 'gallery' ? 'max-w-3xl' : variant === 'compact' ? 'max-w-md' : 'max-w-lg';
    const fieldRows = variant === 'gallery' ? 3 : variant === 'compact' ? 2 : 4;

    return (
        <div
            role="status"
            aria-busy="true"
            aria-live="polite"
            className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0E1116]/75 backdrop-blur-sm p-4"
        >
            <span className="sr-only">{label}</span>
            <div className={`w-full ${widthClass} bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-5 shadow-2xl`}>
                <div className="flex items-center justify-between border-b border-[#E3E6E2] pb-4">
                    <div className="space-y-2">
                        <div className="h-6 w-44 ndc-skeleton rounded-[2px]" />
                        <div className="h-3.5 w-64 max-w-[60vw] ndc-skeleton rounded-[2px]" />
                    </div>
                    <div className="h-6 w-6 ndc-skeleton rounded-[2px]" />
                </div>
                <div aria-hidden="true" className="space-y-4">
                    {Array.from({ length: fieldRows }).map((_, idx) =>
                        variant === 'gallery' ? (
                            <div key={idx} className="border border-[#E3E6E2] p-3 flex items-center gap-3">
                                <div className="w-24 h-16 ndc-skeleton shrink-0" />
                                <div className="flex-1 space-y-2">
                                    <div className="h-3 w-28 ndc-skeleton rounded-[2px]" />
                                    <div className="h-9 w-full ndc-skeleton rounded-[2px]" />
                                </div>
                            </div>
                        ) : (
                            <div key={idx} className="space-y-2">
                                <div className="h-3 w-28 ndc-skeleton rounded-[2px]" />
                                <div className="h-10 w-full ndc-skeleton rounded-[2px]" />
                            </div>
                        )
                    )}
                </div>
                <div className="pt-3 border-t border-[#E3E6E2] flex justify-end gap-3">
                    <div className="h-9 w-20 ndc-skeleton rounded-[2px]" />
                    <div className="h-9 w-32 ndc-skeleton rounded-[2px]" />
                </div>
            </div>
        </div>
    );
}
