import React, { useEffect, useRef, useState } from 'react';

const ASSET_BASE = String(import.meta.env.VITE_ASSET_URL || '').replace(/\/+$/, '');

const STATIC_NDC_IMAGES = new Set([
    'hero-boardroom',
    'pillar-design',
    'pillar-engineering',
    'pillar-video',
    'work-brand-system',
    'work-cinema-set',
    'work-digital-platform',
]);

function resolveUrl(path) {
    if (!path || typeof path !== 'string') return '';
    if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
    if (ASSET_BASE && path.startsWith('/')) {
        return `${ASSET_BASE}${path}`;
    }
    return path;
}

function getStaticNdcBase(src) {
    if (typeof src !== 'string') return null;
    const match = src.match(/^\/images\/ndc\/([a-z0-9-]+)\.webp$/i);
    if (!match || !STATIC_NDC_IMAGES.has(match[1])) return null;
    return `/images/ndc/${match[1]}`;
}

export default function OptimizedImage({
    src,
    alt = '',
    width,
    height,
    sizes = '100vw',
    priority = false,
    placeholder = false,
    className = '',
    pictureClassName = 'block w-full h-full',
    responsiveWidths = null,
    ...rest
}) {
    const imgRef = useRef(null);
    const shouldReveal = placeholder && !priority;
    const [loaded, setLoaded] = useState(!shouldReveal);

    useEffect(() => {
        if (!shouldReveal) {
            setLoaded(true);
            return;
        }
        const el = imgRef.current;
        if (el && el.complete && el.naturalWidth > 0) {
            setLoaded(true);
        } else {
            setLoaded(false);
        }
    }, [src, shouldReveal]);

    const resolvedSrc = resolveUrl(src);
    const ndcBase = getStaticNdcBase(src);
    const uploadBase =
        !ndcBase &&
        typeof src === 'string' &&
        Array.isArray(responsiveWidths) &&
        responsiveWidths.length > 0 &&
        /^\/storage\/uploads\/.+\.webp$/i.test(src)
            ? resolveUrl(src.slice(0, -5))
            : null;

    const imgClassName = shouldReveal
        ? `${className} ndc-img-reveal ${loaded ? 'opacity-100' : 'opacity-0'}`.trim()
        : className;

    const imgElement = (
        <img
            ref={imgRef}
            src={resolvedSrc}
            alt={alt}
            width={width}
            height={height}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            decoding="async"
            onLoad={shouldReveal ? () => setLoaded(true) : undefined}
            onError={shouldReveal ? () => setLoaded(true) : undefined}
            className={imgClassName}
            {...rest}
        />
    );

    if (uploadBase) {
        const srcSetParts = responsiveWidths
            .filter((w) => Number.isFinite(Number(w)) && Number(w) > 0)
            .sort((a, b) => a - b)
            .map((w) => `${uploadBase}-${w}w.webp ${w}w`);
        if (srcSetParts.length > 0) {
            srcSetParts.push(`${resolvedSrc} ${width || 1600}w`);
            return (
                <picture className={pictureClassName}>
                    <source type="image/webp" srcSet={srcSetParts.join(', ')} sizes={sizes} />
                    {imgElement}
                </picture>
            );
        }
    }

    if (!ndcBase) {
        return imgElement;
    }

    const base = resolveUrl(ndcBase);

    return (
        <picture className={pictureClassName}>
            <source
                type="image/avif"
                srcSet={`${base}-480w.avif 480w, ${base}-800w.avif 800w, ${base}.avif 1248w`}
                sizes={sizes}
            />
            <source
                type="image/webp"
                srcSet={`${base}-480w.webp 480w, ${base}-800w.webp 800w, ${base}.webp 1248w`}
                sizes={sizes}
            />
            {imgElement}
        </picture>
    );
}
