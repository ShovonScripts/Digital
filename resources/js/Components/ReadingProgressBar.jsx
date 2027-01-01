import React, { useEffect, useState } from 'react';

export default function ReadingProgressBar() {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        let rafId = null;

        const update = () => {
            rafId = null;
            const doc = document.documentElement;
            const scrollTop = window.scrollY || doc.scrollTop || 0;
            const total = doc.scrollHeight - window.innerHeight;
            if (total <= 0) {
                setProgress(0);
                return;
            }
            const pct = Math.min(100, Math.max(0, (scrollTop / total) * 100));
            setProgress(pct);
        };

        const onScroll = () => {
            if (rafId === null) {
                rafId = window.requestAnimationFrame(update);
            }
        };

        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (rafId !== null) window.cancelAnimationFrame(rafId);
        };
    }, []);

    return (
        <div
            aria-hidden="true"
            className="no-print fixed top-0 left-0 right-0 h-[2.5px] z-[60] pointer-events-none bg-transparent"
        >
            <div
                className="h-full bg-[#C6923A] origin-left transition-[width] duration-75 ease-out"
                style={{ width: `${progress}%` }}
            />
        </div>
    );
}
