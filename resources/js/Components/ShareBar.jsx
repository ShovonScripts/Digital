import React, { useEffect, useState } from 'react';
import { Check, Copy, Printer, Share2 } from 'lucide-react';
import { toast } from '../lib/toast';

function safeAbsoluteUrl(candidate) {
    if (typeof candidate === 'string' && /^https?:\/\//i.test(candidate.trim())) {
        return candidate.trim();
    }
    if (typeof window !== 'undefined' && /^https?:\/\//i.test(window.location.href)) {
        return window.location.href;
    }
    return '';
}

export default function ShareBar({ title = '', url = '', showPrint = false, tone = 'light', className = '' }) {
    const [copied, setCopied] = useState(false);
    const [canNativeShare, setCanNativeShare] = useState(false);
    const [resolvedUrl, setResolvedUrl] = useState(() => safeAbsoluteUrl(url));

    useEffect(() => {
        setResolvedUrl(safeAbsoluteUrl(url));
        setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    }, [url]);

    const encodedUrl = encodeURIComponent(resolvedUrl);
    const encodedTitle = encodeURIComponent(title || '');
    const isDark = tone === 'dark';

    const btnBase = isDark
        ? 'border-white/15 bg-white/5 text-[#F7F8F6] hover:border-[#C6923A] hover:text-[#D9AC5B]'
        : 'border-[#E3E6E2] bg-white text-[#47505B] hover:border-[#12352C] hover:text-[#12352C]';

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(resolvedUrl);
            setCopied(true);
            toast.success('Link copied to clipboard.');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Unable to copy link in this browser context.');
        }
    };

    const handleNativeShare = async () => {
        try {
            await navigator.share({ title, url: resolvedUrl });
        } catch (err) {
            if (err?.name !== 'AbortError') {
                handleCopy();
            }
        }
    };

    return (
        <div className={`no-print flex flex-wrap items-center gap-2 ${className}`}>
            <span
                className={`text-[11px] font-semibold uppercase tracking-[0.12em] mr-1 ${
                    isDark ? 'text-[#A1AAB5]' : 'text-[#5B6470]'
                }`}
            >
                Share:
            </span>

            {canNativeShare && (
                <button
                    type="button"
                    onClick={handleNativeShare}
                    className={`ndc-press inline-flex items-center gap-1.5 px-3 py-1.5 border text-[12px] font-medium rounded-[2px] cursor-pointer ${btnBase}`}
                >
                    <Share2 className="w-3.5 h-3.5" />
                    Share
                </button>
            )}

            {resolvedUrl && (
                <>
                    <a
                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`ndc-press inline-flex items-center px-3 py-1.5 border text-[12px] font-medium rounded-[2px] ${btnBase}`}
                    >
                        LinkedIn
                    </a>
                    <a
                        href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`ndc-press inline-flex items-center px-3 py-1.5 border text-[12px] font-medium rounded-[2px] ${btnBase}`}
                    >
                        X
                    </a>
                    <a
                        href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`ndc-press inline-flex items-center px-3 py-1.5 border text-[12px] font-medium rounded-[2px] ${btnBase}`}
                    >
                        WhatsApp
                    </a>
                </>
            )}

            <button
                type="button"
                onClick={handleCopy}
                className={`ndc-press inline-flex items-center gap-1.5 px-3 py-1.5 border text-[12px] font-medium rounded-[2px] cursor-pointer ${btnBase}`}
            >
                {copied ? <Check className="w-3.5 h-3.5 text-[#12352C]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Link'}
            </button>

            {showPrint && (
                <button
                    type="button"
                    onClick={() => window.print()}
                    className={`ndc-press inline-flex items-center gap-1.5 px-3 py-1.5 border text-[12px] font-medium rounded-[2px] cursor-pointer ${btnBase}`}
                >
                    <Printer className="w-3.5 h-3.5" />
                    Print
                </button>
            )}
        </div>
    );
}
