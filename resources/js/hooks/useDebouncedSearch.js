import { useCallback, useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { reportClientError } from '../lib/errorReporter';
import {
    buildCleanParams,
    createDebounced,
    normalizeSearch,
    serializeQueryKey,
} from '../lib/debounce';

/**
 * Debounced, cancellable, duplicate-safe Inertia GET search/filter manager.
 *
 * - Coalesces keystrokes with a trailing debounce (default 350ms).
 * - Aborts outdated in-flight Inertia visits via `onCancelToken` (backed by AbortController in Inertia v3).
 * - Prevents duplicate requests when normalized params match the in-flight or last settled query.
 * - Uses monotonic sequence IDs so stale callbacks cannot clobber newer UI state or overwrite active input.
 * - Preserves input focus, scroll position, and browser history (`preserveState`, `preserveScroll`, `replace`).
 */
export function useDebouncedSearch({
    endpoint,
    initialSearch = '',
    getParams,
    defaults = {},
    only,
    delay = 350,
    preserveScroll = true,
    preserveState = true,
}) {
    const [search, setSearchState] = useState(initialSearch || '');
    const [isSearching, setIsSearching] = useState(false);
    const [searchError, setSearchError] = useState(null);

    const endpointRef = useRef(endpoint);
    const getParamsRef = useRef(getParams);
    const defaultsRef = useRef(defaults);
    const onlyRef = useRef(only);
    const preserveScrollRef = useRef(preserveScroll);
    const preserveStateRef = useRef(preserveState);

    endpointRef.current = endpoint;
    getParamsRef.current = getParams;
    defaultsRef.current = defaults;
    onlyRef.current = only;
    preserveScrollRef.current = preserveScroll;
    preserveStateRef.current = preserveState;

    const computeParamsAndKey = useCallback((normalizedSearch, overrides = {}) => {
        const raw = getParamsRef.current ? getParamsRef.current(normalizedSearch, overrides) : { search: normalizedSearch };
        const clean = buildCleanParams(raw, defaultsRef.current);
        return {
            params: clean,
            key: serializeQueryKey(endpointRef.current, clean),
        };
    }, []);

    const initialNormalized = normalizeSearch(initialSearch);
    const initialKey = computeParamsAndKey(initialNormalized).key;

    const searchRef = useRef(initialSearch || '');
    const lastSettledKeyRef = useRef(initialKey);
    const lastSyncedServerKeyRef = useRef(initialKey);
    const inFlightKeyRef = useRef(null);
    const cancelTokenRef = useRef(null);
    const requestSeqRef = useRef(0);
    const activeSeqRef = useRef(0);
    const debouncedRef = useRef(null);
    const lastAttemptRef = useRef(null);

    const abortInFlight = useCallback(() => {
        if (cancelTokenRef.current) {
            const token = cancelTokenRef.current;
            cancelTokenRef.current = null;
            token.cancel();
        }
        inFlightKeyRef.current = null;
    }, []);

    const dispatchVisit = useCallback(
        (normalizedSearch, overrides = {}, { fromSearch = true, forceOnSubPage = false } = {}) => {
            const { params, key } = computeParamsAndKey(normalizedSearch, overrides);

            // Prevent duplicate in-flight requests
            if (inFlightKeyRef.current === key) {
                return false;
            }

            // Determine whether current URL is on page > 1
            const isOnSubPage =
                typeof window !== 'undefined' &&
                Number(new URLSearchParams(window.location.search).get('page') || '1') > 1;

            // Skip redundant requests matching the already-loaded query
            if (lastSettledKeyRef.current === key && !(forceOnSubPage && isOnSubPage)) {
                return false;
            }

            // Cancel any outdated in-flight Inertia visit (aborts underlying AbortController)
            abortInFlight();

            const seq = ++requestSeqRef.current;
            activeSeqRef.current = seq;
            inFlightKeyRef.current = key;
            lastAttemptRef.current = { normalizedSearch, overrides, fromSearch, forceOnSubPage };
            setSearchError(null);
            setIsSearching(true);

            const visitOptions = {
                preserveScroll: preserveScrollRef.current,
                preserveState: preserveStateRef.current,
                replace: fromSearch,
                ...(Array.isArray(onlyRef.current) && onlyRef.current.length > 0 ? { only: onlyRef.current } : {}),
                onCancelToken: (token) => {
                    if (activeSeqRef.current === seq) {
                        cancelTokenRef.current = token;
                    } else {
                        token.cancel();
                    }
                },
                onSuccess: () => {
                    if (activeSeqRef.current === seq) {
                        lastSettledKeyRef.current = key;
                        lastSyncedServerKeyRef.current = key;
                        lastAttemptRef.current = null;
                        inFlightKeyRef.current = null;
                        cancelTokenRef.current = null;
                        setSearchError(null);
                    }
                },
                onCancel: () => {
                    if (activeSeqRef.current === seq) {
                        inFlightKeyRef.current = null;
                        cancelTokenRef.current = null;
                        setIsSearching(false);
                    }
                },
                onError: (errors) => {
                    if (activeSeqRef.current === seq) {
                        inFlightKeyRef.current = null;
                        cancelTokenRef.current = null;
                        setIsSearching(false);
                        const firstMsg = errors && Object.values(errors)[0];
                        setSearchError(
                            typeof firstMsg === 'string' && firstMsg
                                ? firstMsg
                                : 'Unable to refresh results. Please try again.'
                        );
                    }
                },
                onHttpException: (response) => {
                    if (activeSeqRef.current === seq) {
                        inFlightKeyRef.current = null;
                        cancelTokenRef.current = null;
                        setIsSearching(false);
                        const status = Number(response?.status || 0);
                        if (status >= 500) {
                            reportClientError({
                                source: 'inertia_search',
                                name: `Http${status}`,
                                message: `Search request failed with status ${status}`,
                                status,
                                requestId: response?.headers?.['x-request-id'] || null,
                            });
                        }
                        setSearchError('The server could not load matching results. Please try again.');
                        return false;
                    }
                },
                onNetworkError: () => {
                    if (activeSeqRef.current === seq) {
                        inFlightKeyRef.current = null;
                        cancelTokenRef.current = null;
                        setIsSearching(false);
                        setSearchError('Network error — check your connection and retry.');
                        return false;
                    }
                },
                onFinish: () => {
                    if (activeSeqRef.current === seq) {
                        inFlightKeyRef.current = null;
                        cancelTokenRef.current = null;
                        setIsSearching(false);
                    }
                },
            };

            router.get(endpointRef.current, params, visitOptions);
            return true;
        },
        [abortInFlight, computeParamsAndKey]
    );

    if (!debouncedRef.current) {
        debouncedRef.current = createDebounced((rawValue) => {
            dispatchVisit(normalizeSearch(rawValue), {}, { fromSearch: true, forceOnSubPage: false });
        }, delay);
    }

    // Sync local input when server filters change externally (Back/Forward, pagination link, full reload),
    // but never overwrite newer in-progress typing when an older response resolves.
    const serverSearch = initialSearch || '';
    const serverKey = computeParamsAndKey(normalizeSearch(serverSearch)).key;

    useEffect(() => {
        if (serverKey === lastSyncedServerKeyRef.current) {
            return;
        }
        if (debouncedRef.current?.isPending() || inFlightKeyRef.current !== null) {
            return;
        }
        lastSyncedServerKeyRef.current = serverKey;
        lastSettledKeyRef.current = serverKey;
        if (searchRef.current !== serverSearch) {
            searchRef.current = serverSearch;
            setSearchState(serverSearch);
        }
    }, [serverKey, serverSearch]);

    // Cancel pending timer and abort any in-flight search request on unmount
    useEffect(() => {
        return () => {
            debouncedRef.current?.cancel();
            abortInFlight();
        };
    }, [abortInFlight]);

    const setSearch = useCallback((nextValue) => {
        searchRef.current = nextValue;
        setSearchState(nextValue);
        debouncedRef.current?.(nextValue);
    }, []);

    const triggerSearch = useCallback(
        (explicitValue) => {
            debouncedRef.current?.cancel();
            const value = explicitValue !== undefined ? explicitValue : searchRef.current;
            if (explicitValue !== undefined && explicitValue !== searchRef.current) {
                searchRef.current = explicitValue;
                setSearchState(explicitValue);
            }
            return dispatchVisit(normalizeSearch(value), {}, { fromSearch: true, forceOnSubPage: false });
        },
        [dispatchVisit]
    );

    const triggerFilter = useCallback(
        (overrides = {}, { fromSearch = false } = {}) => {
            debouncedRef.current?.cancel();
            let targetSearch = searchRef.current;
            if (Object.prototype.hasOwnProperty.call(overrides, 'search')) {
                targetSearch = overrides.search || '';
                searchRef.current = targetSearch;
                setSearchState(targetSearch);
            }
            return dispatchVisit(normalizeSearch(targetSearch), overrides, {
                fromSearch,
                forceOnSubPage: !fromSearch,
            });
        },
        [dispatchVisit]
    );

    const cancelPending = useCallback(() => {
        debouncedRef.current?.cancel();
        abortInFlight();
        setIsSearching(false);
    }, [abortInFlight]);

    const retrySearch = useCallback(() => {
        const last = lastAttemptRef.current;
        if (!last) return false;
        debouncedRef.current?.cancel();
        return dispatchVisit(last.normalizedSearch, last.overrides, {
            fromSearch: last.fromSearch,
            forceOnSubPage: last.forceOnSubPage,
        });
    }, [dispatchVisit]);

    const clearSearchError = useCallback(() => {
        setSearchError(null);
    }, []);

    return {
        search,
        setSearch,
        isSearching,
        searchError,
        retrySearch,
        clearSearchError,
        triggerSearch,
        triggerFilter,
        cancelPending,
    };
}
