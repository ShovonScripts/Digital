/**
 * Normalize a search query string to match server-side trim() semantics.
 */
export function normalizeSearch(value) {
    return String(value ?? '').trim();
}

/**
 * Strip empty values and explicit default values so query strings stay canonical
 * (e.g., omitting `status=all` and empty `search` to avoid duplicate request keys).
 */
export function buildCleanParams(params = {}, defaults = {}) {
    const clean = {};
    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null || value === '') continue;
        if (Object.prototype.hasOwnProperty.call(defaults, key) && value === defaults[key]) continue;
        if (value === false) continue;
        clean[key] = value === true ? '1' : String(value);
    }
    return clean;
}

/**
 * Deterministic canonical key for duplicate-request detection across filters.
 */
export function serializeQueryKey(endpoint, params = {}) {
    const sorted = Object.keys(params)
        .sort()
        .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(params[k]))}`)
        .join('&');
    return sorted ? `${endpoint}?${sorted}` : endpoint;
}

/**
 * Lightweight trailing-edge debounce controller with cancel(), flush(), and isPending().
 */
export function createDebounced(fn, delay = 350) {
    let timerId = null;
    let lastArgs = null;

    const invoke = () => {
        timerId = null;
        const args = lastArgs;
        lastArgs = null;
        if (args !== null) {
            fn(...args);
        }
    };

    const debounced = (...args) => {
        lastArgs = args;
        if (timerId !== null) {
            clearTimeout(timerId);
        }
        timerId = setTimeout(invoke, delay);
    };

    debounced.cancel = () => {
        if (timerId !== null) {
            clearTimeout(timerId);
            timerId = null;
        }
        lastArgs = null;
    };

    debounced.flush = () => {
        if (timerId !== null) {
            clearTimeout(timerId);
            invoke();
        }
    };

    debounced.isPending = () => timerId !== null;

    return debounced;
}
