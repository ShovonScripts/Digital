import React, { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowUp, ArrowUpRight, MessageSquare } from 'lucide-react';

export default function BackToTopAndMobileCta({
    currentPath = '/',
    whatsappLink = 'https://wa.me/447449728800',
    ctaLabel = 'Book Audit',
}) {
    const [showTop, setShowTop] = useState(false);

    const hideMobileBar =
        currentPath === '/audit' ||
        currentPath.startsWith('/p/') ||
        currentPath.startsWith('/preview/') ||
        currentPath.startsWith('/newsletter/');

    useEffect(() => {
        const onScroll = () => {
            setShowTop((window.scrollY || 0) > 520);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const scrollToTop = () => {
        const prefersReduced =
            typeof window !== 'undefined' &&
            window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    };

    return (
        <>
            {showTop && (
                <button
                    type="button"
                    onClick={scrollToTop}
                    aria-label="Back to top"
                    className={`no-print ndc-press fixed right-5 z-30 inline-flex items-center justify-center w-11 h-11 rounded-[2px] bg-[#0E1116] text-[#F7F8F6] border border-white/15 shadow-lg hover:bg-[#12352C] hover:border-[#C6923A] cursor-pointer ${
                        hideMobileBar ? 'bottom-5' : 'bottom-20 lg:bottom-6'
                    }`}
                >
                    <ArrowUp className="w-4 h-4 text-[#C6923A]" />
                </button>
            )}

            {!hideMobileBar && (
                <div className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0E1116]/95 backdrop-blur-md border-t border-white/15 px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] flex items-center gap-2.5">
                    <a
                        href={whatsappLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ndc-press flex-1 inline-flex items-center justify-center gap-1.5 border border-white/25 text-[#F7F8F6] py-2.5 px-3 rounded-[2px] text-[13px] font-medium"
                    >
                        <MessageSquare className="w-4 h-4 text-[#C6923A]" />
                        WhatsApp
                    </a>
                    <Link
                        href="/audit"
                        className="ndc-press flex-[1.35] inline-flex items-center justify-center gap-1.5 bg-[#C6923A] text-[#0E1116] py-2.5 px-3 rounded-[2px] text-[13px] font-semibold"
                    >
                        {ctaLabel}
                        <ArrowUpRight className="w-4 h-4" />
                    </Link>
                </div>
            )}
        </>
    );
}
