import React from 'react';
import { Link } from '@inertiajs/react';

function decodeLabel(label) {
    return String(label || '')
        .replace(/&laquo;/g, '«')
        .replace(/&raquo;/g, '»')
        .replace(/&amp;/g, '&');
}

export default function AdminPagination({ links = [], className = '' }) {
    if (!Array.isArray(links) || links.length <= 3) return null;

    return (
        <div className={`flex flex-wrap items-center justify-center gap-1.5 ${className}`.trim()}>
            {links.map((link, idx) => {
                const cleanLabel = decodeLabel(link.label);
                return link.url ? (
                    <Link
                        key={idx}
                        href={link.url}
                        preserveScroll
                        className={`px-3 py-1.5 text-[12px] border rounded-[2px] ${
                            link.active
                                ? 'bg-[#12352C] text-white border-[#12352C]'
                                : 'bg-white text-[#47505B] border-[#E3E6E2] hover:border-[#12352C]'
                        }`}
                    >
                        {cleanLabel}
                    </Link>
                ) : (
                    <span
                        key={idx}
                        className="px-3 py-1.5 text-[12px] border border-[#E3E6E2] text-[#A1AAB5] bg-[#F7F8F6] rounded-[2px]"
                    >
                        {cleanLabel}
                    </span>
                );
            })}
        </div>
    );
}
