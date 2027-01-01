import React, { useEffect, useMemo, useRef, useState } from 'react';

function parseMetric(raw) {
    const str = String(raw ?? '').trim();
    const match = str.match(/^([^0-9.-]*)(-?\d+(?:\.\d+)?)(.*)$/);
    if (!match) return null;
    const [, prefix, numStr, suffix] = match;
    const target = Number(numStr);
    if (!Number.isFinite(target)) return null;
    const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
    return { prefix, target, suffix, decimals, raw: str };
}

export default function AnimatedMetric({ value, className = '' }) {
    const parsed = useMemo(() => parseMetric(value), [value]);
    const ref = useRef(null);
    const [display, setDisplay] = useState(String(value ?? ''));
    const animatedRef = useRef(false);

    useEffect(() => {
        setDisplay(String(value ?? ''));
        animatedRef.current = false;
    }, [value]);

    useEffect(() => {
        if (!parsed || animatedRef.current) return;
        const el = ref.current;
        if (!el || typeof IntersectionObserver === 'undefined') return;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

        let rafId = null;
        const observer = new IntersectionObserver(
            (entries) => {
                if (!entries[0]?.isIntersecting || animatedRef.current) return;
                animatedRef.current = true;
                observer.disconnect();

                const duration = 700;
                const start = performance.now();
                const tick = (now) => {
                    const elapsed = now - start;
                    const t = Math.min(1, elapsed / duration);
                    const eased = 1 - Math.pow(1 - t, 3);
                    const current = parsed.target * eased;
                    const formatted =
                        parsed.decimals > 0
                            ? current.toFixed(parsed.decimals)
                            : Math.round(current).toString();
                    setDisplay(t >= 1 ? parsed.raw : `${parsed.prefix}${formatted}${parsed.suffix}`);
                    if (t < 1) {
                        rafId = window.requestAnimationFrame(tick);
                    }
                };
                rafId = window.requestAnimationFrame(tick);
            },
            { threshold: 0.35 }
        );

        observer.observe(el);
        return () => {
            observer.disconnect();
            if (rafId !== null) window.cancelAnimationFrame(rafId);
        };
    }, [parsed]);

    return (
        <span ref={ref} className={`tabular-nums ${className}`}>
            {display}
        </span>
    );
}
