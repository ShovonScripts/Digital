export function slugifyHeading(text, fallback = 'section') {
    const clean = String(text || '')
        .toLowerCase()
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[`*_~]/g, '')
        .replace(/[^a-z0-9\u0980-\u09FF\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
    return clean || fallback;
}

export function extractMarkdownHeadings(content = '') {
    const lines = String(content || '').replace(/\r\n?/g, '\n').split('\n');
    const seen = new Map();
    const headings = [];
    let inFence = false;

    for (const rawLine of lines) {
        const trimmed = rawLine.trim();
        if (trimmed.startsWith('```')) {
            inFence = !inFence;
            continue;
        }
        if (inFence) continue;
        const match = trimmed.match(/^(#{1,3})\s+(.+)$/);
        if (!match) continue;
        const level = match[1].length <= 2 ? 2 : 3;
        const rawText = match[2]
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            .replace(/[`*]/g, '')
            .trim();
        const base = slugifyHeading(rawText, `section-${headings.length + 1}`);
        const count = seen.get(base) || 0;
        seen.set(base, count + 1);
        const id = count === 0 ? base : `${base}-${count + 1}`;
        headings.push({ id, level, text: rawText });
    }

    return headings;
}
