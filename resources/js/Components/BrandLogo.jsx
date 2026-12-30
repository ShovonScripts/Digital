import React from 'react';
import { usePage } from '@inertiajs/react';

export default function BrandLogo({ variant = 'dark', showSubtitle = true, className = '' }) {
    const page = usePage();
    const site = page?.props?.site || {};
    const isLightText = variant === 'light';
    const primaryColor = isLightText ? '#F7F8F6' : 'var(--color-obsidian, #0E1116)';
    const subColor = isLightText ? '#A1AAB5' : '#47505B';
    const boxFill = isLightText ? 'var(--color-forest, #12352C)' : 'var(--color-obsidian, #0E1116)';
    const boxBorder = isLightText ? 'rgba(198, 146, 58, 0.45)' : 'var(--color-forest, #12352C)';

    const wordmark = (site.brand_wordmark || site.short_name || 'Nasir Digital').trim();
    const subtitle = site.brand_subtitle !== undefined ? String(site.brand_subtitle).trim() : 'Consultancy Ltd';
    const logoUrl = typeof site.logo_path === 'string' && site.logo_path.trim() !== '' ? site.logo_path.trim() : '';

    return (
        <span className={`inline-flex items-center gap-3 select-none ${className}`}>
            {logoUrl ? (
                <img
                    src={logoUrl}
                    alt={wordmark}
                    className="h-9 w-auto max-w-[140px] object-contain shrink-0"
                />
            ) : (
                <svg
                    width="36"
                    height="36"
                    viewBox="0 0 36 36"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                    className="shrink-0"
                >
                    <rect
                        x="0.75"
                        y="0.75"
                        width="34.5"
                        height="34.5"
                        rx="3"
                        fill={boxFill}
                        stroke={boxBorder}
                        strokeWidth="1.5"
                    />
                    <path
                        d="M9.5 25V11H12.7L19.1 20.6V11H22.1V25H19L12.5 15.2V25H9.5Z"
                        fill="#F7F8F6"
                    />
                    <rect x="24" y="21" width="3.5" height="4" style={{ fill: 'var(--color-brass, #C6923A)' }} />
                    <rect x="24" y="11" width="3.5" height="8" style={{ fill: 'var(--color-brass, #C6923A)', fillOpacity: 0.28 }} />
                </svg>
            )}

            <span className="flex flex-col leading-none">
                <span
                    className="font-sans text-[15px] font-semibold tracking-[-0.015em]"
                    style={{ color: primaryColor }}
                >
                    {wordmark}
                </span>
                {showSubtitle && subtitle !== '' && (
                    <span
                        className="mt-[3px] font-sans text-[10px] font-medium uppercase tracking-[0.14em]"
                        style={{ color: subColor }}
                    >
                        {subtitle}
                    </span>
                )}
            </span>
        </span>
    );
}
