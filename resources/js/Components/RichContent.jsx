import React, { useMemo } from 'react';
import { slugifyHeading } from '../lib/slugify';

function isSafeHref(url) {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === 'mailto:') {
            return /^mailto:[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/i.test(trimmed);
        }
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

function renderInline(text, keyPrefix = 'in') {
    if (!text) return null;

    const pattern = /(\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
    const parts = [];
    let lastIndex = 0;
    let match;
    let idx = 0;

    while ((match = pattern.exec(text)) !== null) {
        if (match.index > lastIndex) {
            parts.push(text.slice(lastIndex, match.index));
        }

        const key = `${keyPrefix}-${idx++}`;
        if (match[2] !== undefined && match[3] !== undefined) {
            const label = match[2];
            const href = match[3];
            if (isSafeHref(href)) {
                const isExternal = href.startsWith('http://') || href.startsWith('https://');
                parts.push(
                    <a
                        key={key}
                        href={href}
                        target={isExternal ? '_blank' : undefined}
                        rel={isExternal ? 'noopener noreferrer' : undefined}
                        className="text-[#12352C] underline decoration-[#C6923A]/70 underline-offset-4 hover:decoration-[#12352C] font-medium transition-colors"
                    >
                        {label}
                    </a>
                );
            } else {
                parts.push(<span key={key}>{label}</span>);
            }
        } else if (match[4] !== undefined) {
            parts.push(
                <code
                    key={key}
                    className="px-1.5 py-0.5 bg-[#ECEEEB] text-[#0E1116] rounded-[2px] text-[0.88em] font-mono"
                >
                    {match[4]}
                </code>
            );
        } else if (match[5] !== undefined) {
            parts.push(
                <strong key={key} className="font-semibold text-[#0E1116]">
                    {match[5]}
                </strong>
            );
        } else if (match[6] !== undefined) {
            parts.push(
                <em key={key} className="italic">
                    {match[6]}
                </em>
            );
        }

        lastIndex = pattern.lastIndex;
    }

    if (lastIndex < text.length) {
        parts.push(text.slice(lastIndex));
    }

    return parts.length > 0 ? parts : text;
}

function parseBlocks(content) {
    const lines = String(content || '').replace(/\r\n?/g, '\n').split('\n');
    const blocks = [];
    const seenHeadingIds = new Map();
    let i = 0;

    while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();

        if (trimmed === '') {
            i++;
            continue;
        }

        if (trimmed.startsWith('```')) {
            const codeLines = [];
            i++;
            while (i < lines.length && !lines[i].trim().startsWith('```')) {
                codeLines.push(lines[i]);
                i++;
            }
            i++;
            blocks.push(
                <pre
                    key={`code-${blocks.length}`}
                    className="my-6 p-5 bg-[#0E1116] text-[#F7F8F6] rounded-[2px] overflow-x-auto text-[13.5px] leading-relaxed font-mono border border-white/10"
                >
                    <code>{codeLines.join('\n')}</code>
                </pre>
            );
            continue;
        }

        if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
            blocks.push(<hr key={`hr-${blocks.length}`} className="my-8 border-[#E3E6E2]" />);
            i++;
            continue;
        }

        const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
        if (headingMatch) {
            const level = headingMatch[1].length;
            const text = headingMatch[2];
            const plain = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*]/g, '').trim();
            const baseId = slugifyHeading(plain, `section-${blocks.length + 1}`);
            const seenCount = seenHeadingIds.get(baseId) || 0;
            seenHeadingIds.set(baseId, seenCount + 1);
            const headingId = seenCount === 0 ? baseId : `${baseId}-${seenCount + 1}`;
            if (level <= 2) {
                blocks.push(
                    <h2
                        key={`h2-${blocks.length}`}
                        id={headingId}
                        className="group scroll-mt-28 font-display text-2xl md:text-[30px] text-[#0E1116] leading-snug tracking-[-0.015em] mt-10 mb-4"
                    >
                        {renderInline(text, `h2-${blocks.length}`)}
                        <a
                            href={`#${headingId}`}
                            aria-label={`Link to section ${plain}`}
                            className="no-print ml-2 text-[#C6923A] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity font-sans text-lg align-middle"
                        >
                            #
                        </a>
                    </h2>
                );
            } else {
                blocks.push(
                    <h3
                        key={`h3-${blocks.length}`}
                        id={headingId}
                        className="group scroll-mt-28 font-display text-xl md:text-2xl text-[#0E1116] leading-snug mt-8 mb-3"
                    >
                        {renderInline(text, `h3-${blocks.length}`)}
                        <a
                            href={`#${headingId}`}
                            aria-label={`Link to section ${plain}`}
                            className="no-print ml-2 text-[#C6923A] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity font-sans text-base align-middle"
                        >
                            #
                        </a>
                    </h3>
                );
            }
            i++;
            continue;
        }

        if (trimmed.startsWith('> ')) {
            const quoteLines = [];
            while (i < lines.length && lines[i].trim().startsWith('> ')) {
                quoteLines.push(lines[i].trim().slice(2));
                i++;
            }
            blocks.push(
                <blockquote
                    key={`bq-${blocks.length}`}
                    className="my-7 pl-5 py-1 border-l-2 border-[#C6923A] font-display italic text-[20px] leading-relaxed text-[#252D37]"
                >
                    {renderInline(quoteLines.join(' '), `bq-${blocks.length}`)}
                </blockquote>
            );
            continue;
        }

        if (/^[-*]\s+/.test(trimmed)) {
            const items = [];
            while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
                items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
                i++;
            }
            blocks.push(
                <ul key={`ul-${blocks.length}`} className="my-5 space-y-2.5 pl-5 list-disc marker:text-[#C6923A]">
                    {items.map((item, idx) => (
                        <li key={idx} className="text-[16.5px] leading-[1.75] text-[#2F3742]">
                            {renderInline(item, `ul-${blocks.length}-${idx}`)}
                        </li>
                    ))}
                </ul>
            );
            continue;
        }

        if (/^\d+\.\s+/.test(trimmed)) {
            const items = [];
            while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
                items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
                i++;
            }
            blocks.push(
                <ol key={`ol-${blocks.length}`} className="my-5 space-y-2.5 pl-5 list-decimal marker:text-[#12352C] marker:font-semibold">
                    {items.map((item, idx) => (
                        <li key={idx} className="text-[16.5px] leading-[1.75] text-[#2F3742]">
                            {renderInline(item, `ol-${blocks.length}-${idx}`)}
                        </li>
                    ))}
                </ol>
            );
            continue;
        }

        const paragraphLines = [trimmed];
        i++;
        while (
            i < lines.length &&
            lines[i].trim() !== '' &&
            !lines[i].trim().startsWith('#') &&
            !lines[i].trim().startsWith('> ') &&
            !lines[i].trim().startsWith('```') &&
            !/^[-*]\s+/.test(lines[i].trim()) &&
            !/^\d+\.\s+/.test(lines[i].trim()) &&
            !/^---+$/.test(lines[i].trim())
        ) {
            paragraphLines.push(lines[i].trim());
            i++;
        }

        blocks.push(
            <p
                key={`p-${blocks.length}`}
                className="my-5 text-[16.5px] leading-[1.82] text-[#2F3742]"
            >
                {renderInline(paragraphLines.join(' '), `p-${blocks.length}`)}
            </p>
        );
    }

    return blocks;
}

export default function RichContent({ content = '', className = '' }) {
    const blocks = useMemo(() => parseBlocks(content), [content]);

    return <div className={`ndc-prose ${className}`}>{blocks}</div>;
}
