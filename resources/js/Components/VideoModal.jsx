import React, { useEffect } from 'react';
import { X, ExternalLink, Play } from 'lucide-react';
import OptimizedImage from './OptimizedImage';

function parseVideoUrl(url) {
    if (!url || !/^https?:\/\//i.test(url.trim())) return { type: 'none' };
    const cleanUrl = url.trim();

    const ytMatch = cleanUrl.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (ytMatch) {
        return {
            type: 'iframe',
            src: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`,
        };
    }

    const vimeoMatch = cleanUrl.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vimeoMatch) {
        return {
            type: 'iframe',
            src: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`,
        };
    }

    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(cleanUrl)) {
        return {
            type: 'video',
            src: cleanUrl,
        };
    }

    return {
        type: 'external',
        src: cleanUrl,
    };
}

export default function VideoModal({ isOpen, onClose, title, videoUrl, poster }) {
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', onKey);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const parsed = parseVideoUrl(videoUrl);

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={title || 'Video Showcase'}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0E1116]/88 backdrop-blur-md p-4 md:p-8"
            onClick={onClose}
        >
            <div
                className="ndc-modal-enter relative w-full max-w-4xl bg-[#0E1116] border border-white/15 rounded-[3px] overflow-hidden shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
                    <h3 className="font-display text-lg text-[#F7F8F6] truncate pr-4">
                        {title || 'NDC Production Showcase'}
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close video modal"
                        className="ndc-press inline-flex items-center justify-center w-9 h-9 rounded-[2px] text-[#A1AAB5] hover:text-white hover:bg-white/10 cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="aspect-video bg-black flex items-center justify-center">
                    {parsed.type === 'none' && (
                        <div className="text-center px-6 space-y-2">
                            <p className="font-display text-xl text-[#F7F8F6]">Video unavailable</p>
                            <p className="text-sm text-[#A1AAB5]">No valid HTTPS video link is configured for this showcase yet.</p>
                        </div>
                    )}
                    {parsed.type === 'iframe' && (
                        <iframe
                            src={parsed.src}
                            title={title || 'Video player'}
                            className="w-full h-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                        />
                    )}
                    {parsed.type === 'video' && (
                        <video
                            src={parsed.src}
                            poster={poster}
                            controls
                            autoPlay
                            className="w-full h-full object-contain"
                        />
                    )}
                    {parsed.type === 'external' && (
                        <div className="relative w-full h-full flex items-center justify-center">
                            {poster && (
                                <OptimizedImage
                                    src={poster}
                                    alt={title || 'NDC showcase'}
                                    width="1248"
                                    height="832"
                                    sizes="(min-width: 1024px) 896px, 100vw"
                                    pictureClassName="absolute inset-0 block w-full h-full"
                                    className="w-full h-full object-cover opacity-35"
                                />
                            )}
                            <div className="relative z-10 text-center px-6 max-w-md space-y-5">
                                <div className="mx-auto w-14 h-14 rounded-full bg-[#C6923A] text-[#0E1116] flex items-center justify-center">
                                    <Play className="w-6 h-6 ml-0.5" />
                                </div>
                                <p className="text-[#F7F8F6] font-display text-2xl">
                                    Watch on our Official Showcase Channel
                                </p>
                                <p className="text-sm text-[#A1AAB5] leading-relaxed">
                                    To maintain ultra-fast page delivery, full-resolution showreels stream directly from our official video channel.
                                </p>
                                <a
                                    href={parsed.src}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="ndc-press inline-flex items-center gap-2 bg-[#F7F8F6] text-[#0E1116] px-6 py-3 rounded-[2px] text-sm font-semibold hover:bg-[#ECEEEB]"
                                >
                                    Open Video Showcase
                                    <ExternalLink className="w-4 h-4" />
                                </a>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
