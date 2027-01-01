import React from 'react';
import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';

export default function Breadcrumbs({ items = [], tone = 'dark', className = '' }) {
    if (!Array.isArray(items) || items.length === 0) return null;

    const isDark = tone === 'dark';

    return (
        <nav aria-label="Breadcrumb" className={`no-print ${className}`}>
            <ol className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
                {items.map((item, idx) => {
                    const isLast = idx === items.length - 1;
                    return (
                        <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
                            {idx > 0 && (
                                <ChevronRight
                                    className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-white/30' : 'text-[#A1AAB5]'}`}
                                    aria-hidden="true"
                                />
                            )}
                            {item.href && !isLast ? (
                                <Link
                                    href={item.href}
                                    className={`transition-colors truncate max-w-[200px] sm:max-w-none ${
                                        isDark
                                            ? 'text-[#A1AAB5] hover:text-white'
                                            : 'text-[#5B6470] hover:text-[#12352C]'
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            ) : (
                                <span
                                    aria-current={isLast ? 'page' : undefined}
                                    className={`truncate max-w-[240px] sm:max-w-md ${
                                        isDark ? 'text-[#F7F8F6] font-medium' : 'text-[#0E1116] font-medium'
                                    }`}
                                >
                                    {item.label}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
