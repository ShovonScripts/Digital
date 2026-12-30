const MAX_REPORTS_PER_PAGE = 10;
const REPORTED_KEYS = new Set();
let reportCount = 0;
let globalsInstalled = false;

const BENIGN_PATTERNS = [
    /ResizeObserver loop limit exceeded/i,
    /ResizeObserver loop completed with undelivered notifications/i,
    /Script error\.?$/i,
];

function readCookie(name) {
    if (typeof document === 'undefined') return '';
    const prefix = `${name}=`;
    const parts = document.cookie.split(';');
    for (const part of parts) {
        const trimmed = part.trim();
        if (trimmed.startsWith(prefix)) {
            return decodeURIComponent(trimmed.slice(prefix.length));
        }
    }
    return '';
}

function safePath() {
    if (typeof window === 'undefined') return '/';
    return (window.location.pathname || '/').slice(0, 200);
}

function extractMessage(error) {
    if (!error) return 'Unknown error';
    if (typeof error === 'string') return error;
    if (typeof error.message === 'string' && error.message.trim()) return error.message;
    return String(error);
}

function isBenign(error, message) {
    if (error?.name === 'AbortError' || error?.isAborted) return true;
    return BENIGN_PATTERNS.some((re) => re.test(message));
}

export function reportClientError({
    source = 'window_error',
    error = null,
    message = '',
    name = '',
    component = '',
    status = null,
    requestId = null,
} = {}) {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
    if (reportCount >= MAX_REPORTS_PER_PAGE) return;

    const finalMessage = String(message || extractMessage(error)).trim().slice(0, 500);
    if (!finalMessage || isBenign(error, finalMessage)) return;
    if (finalMessage.includes('/telemetry/errors')) return;

    const finalName = String(name || error?.name || 'Error').slice(0, 120);
    const path = safePath();
    const dedupeKey = `${source}|${finalName}|${finalMessage.slice(0, 120)}|${path}`;
    if (REPORTED_KEYS.has(dedupeKey)) return;

    REPORTED_KEYS.add(dedupeKey);
    reportCount += 1;

    const xsrfToken = readCookie('XSRF-TOKEN');
    const headers = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };
    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    const body = {
        source,
        name: finalName,
        message: finalMessage,
        path,
        ...(component ? { component: String(component).slice(0, 200) } : {}),
        ...(typeof status === 'number' ? { status } : {}),
        ...(requestId ? { request_id: String(requestId).slice(0, 64) } : {}),
        ...(typeof error?.stack === 'string' && error.stack ? { stack: error.stack.slice(0, 1000) } : {}),
    };

    try {
        fetch('/telemetry/errors', {
            method: 'POST',
            credentials: 'same-origin',
            keepalive: true,
            headers,
            body: JSON.stringify(body),
        }).catch(() => {
            // Never trigger secondary unhandled rejections from telemetry itself.
        });
    } catch {
        // Silently ignore telemetry transport failures.
    }
}

export function installGlobalErrorHandlers() {
    if (typeof window === 'undefined' || globalsInstalled) return;
    globalsInstalled = true;

    window.addEventListener('error', (event) => {
        if (!event) return;
        // Ignore broken image/asset element errors without JS error context
        if (event.target && event.target !== window && !event.error) return;
        reportClientError({
            source: 'window_error',
            error: event.error,
            message: event.message || 'Uncaught window error',
        });
    });

    window.addEventListener('unhandledrejection', (event) => {
        if (!event) return;
        const reason = event.reason;
        reportClientError({
            source: 'unhandled_rejection',
            error: reason instanceof Error ? reason : null,
            message: extractMessage(reason),
        });
    });
}
