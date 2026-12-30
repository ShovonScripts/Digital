import { reportClientError } from './errorReporter';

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

/**
 * Send a concurrent-safe JSON mutation request with Laravel CSRF protection.
 * Unlike Inertia router visits, overlapping requests will NOT cancel each other.
 * Supports optional AbortSignal for cancelling outdated requests.
 */
export async function optimisticRequest(url, { method = 'PATCH', body = {}, signal, timeoutMs = 15000 } = {}) {
    const xsrfToken = readCookie('XSRF-TOKEN');
    const metaToken =
        typeof document !== 'undefined'
            ? document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
            : '';

    const headers = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };

    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    } else if (metaToken) {
        headers['X-CSRF-TOKEN'] = metaToken;
    }

    const controller = new AbortController();
    let timedOut = false;
    const onCallerAbort = () => controller.abort();
    if (signal) {
        if (signal.aborted) {
            controller.abort();
        } else {
            signal.addEventListener('abort', onCallerAbort, { once: true });
        }
    }

    const timer =
        timeoutMs > 0
            ? setTimeout(() => {
                  timedOut = true;
                  controller.abort();
              }, timeoutMs)
            : null;

    let response;
    try {
        response = await fetch(url, {
            method,
            credentials: 'same-origin',
            headers,
            signal: controller.signal,
            body: method === 'DELETE' ? undefined : JSON.stringify(body),
        });
    } catch (err) {
        if (timedOut) {
            const timeoutError = new Error('The request timed out. Changes were reverted — please try again.');
            timeoutError.name = 'TimeoutError';
            timeoutError.status = 0;
            reportClientError({
                source: 'api_request',
                error: timeoutError,
                message: `Timeout after ${timeoutMs}ms on ${method} ${url}`,
                status: 0,
            });
            throw timeoutError;
        }
        if (err?.name === 'AbortError' || signal?.aborted) {
            const abortError = new Error('Request cancelled.');
            abortError.name = 'AbortError';
            abortError.isAborted = true;
            throw abortError;
        }
        const networkError = new Error('Network error — could not reach the server. Changes were reverted.');
        networkError.status = 0;
        throw networkError;
    } finally {
        if (timer) clearTimeout(timer);
        if (signal) signal.removeEventListener('abort', onCallerAbort);
    }

    const requestId = response.headers?.get?.('X-Request-Id') || null;

    let payload = null;
    try {
        payload = await response.json();
    } catch {
        payload = null;
    }

    if (!response.ok) {
        let message = 'Update failed. Changes were reverted.';
        if (response.status === 419) {
            message = 'Your session expired. Refresh the page and try again.';
        } else if (response.status === 403) {
            message = payload?.message || 'You do not have permission to perform this action.';
        } else if (response.status === 429) {
            message = 'Too many rapid requests. Please wait a moment and try again.';
        } else if (response.status === 422 && payload?.errors) {
            const firstField = Object.keys(payload.errors)[0];
            message = firstField ? payload.errors[firstField][0] : payload.message || message;
        } else if (payload?.message) {
            message = payload.message;
        }

        if (response.status >= 500) {
            const ref = requestId || payload?.request_id || null;
            if (ref) {
                message = `${message} (Ref: ${ref.slice(0, 8)})`;
            }
            reportClientError({
                source: 'api_request',
                name: `Http${response.status}`,
                message: `Server error on ${method} ${url}`,
                status: response.status,
                requestId: ref,
            });
        }

        const err = new Error(message);
        err.status = response.status;
        err.requestId = requestId || payload?.request_id || null;
        err.errors = payload?.errors || null;
        throw err;
    }

    return payload || {};
}
