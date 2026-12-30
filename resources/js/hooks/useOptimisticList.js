import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Manages concurrent-safe optimistic mutations for a keyed list of records.
 * - Tracks per-item request sequence numbers so out-of-order responses never overwrite newer state.
 * - Tracks last server-confirmed snapshot per item for exact rollback on error.
 * - Deduplicates overlapping remove/restore clicks on the same item.
 */
export function useOptimisticList(serverItems = []) {
    const [items, setItemsState] = useState(serverItems);
    const itemsRef = useRef(serverItems);
    const committedRef = useRef(new Map());
    const seqRef = useRef(new Map());
    const committedSeqRef = useRef(new Map());
    const pendingSetRef = useRef(new Set());

    const commitItems = useCallback((updater) => {
        setItemsState((prev) => {
            const next = typeof updater === 'function' ? updater(prev) : updater;
            itemsRef.current = next;
            return next;
        });
    }, []);

    useEffect(() => {
        // Keep client list synced when Inertia delivers fresh page props
        itemsRef.current = serverItems;
        setItemsState(serverItems);
        const nextCommitted = new Map();
        for (const item of serverItems) {
            nextCommitted.set(item.id, item);
        }
        committedRef.current = nextCommitted;
        seqRef.current.clear();
        committedSeqRef.current.clear();
        pendingSetRef.current.clear();
    }, [serverItems]);

    const patchItem = useCallback(async (id, optimisticPatch, requestFn, { onSuccess, onError } = {}) => {
        const current = itemsRef.current.find((row) => row.id === id);
        if (!current) return;

        if (!committedRef.current.has(id)) {
            committedRef.current.set(id, current);
        }

        const nextSeq = (seqRef.current.get(id) ?? 0) + 1;
        seqRef.current.set(id, nextSeq);

        const optimisticItem = { ...current, ...optimisticPatch };
        const nextList = itemsRef.current.map((row) => (row.id === id ? optimisticItem : row));
        itemsRef.current = nextList;
        setItemsState(nextList);

        try {
            const result = await requestFn(optimisticItem, current);
            const serverItem = result?.item ?? optimisticItem;

            if (nextSeq >= (committedSeqRef.current.get(id) ?? 0)) {
                committedSeqRef.current.set(id, nextSeq);
                committedRef.current.set(id, serverItem);
            }

            if (seqRef.current.get(id) === nextSeq) {
                commitItems((prev) => prev.map((row) => (row.id === id ? serverItem : row)));
            }

            onSuccess?.(result, serverItem);
        } catch (err) {
            if (seqRef.current.get(id) === nextSeq) {
                const rollbackItem = committedRef.current.get(id) ?? current;
                commitItems((prev) => prev.map((row) => (row.id === id ? rollbackItem : row)));
            }
            onError?.(err);
        }
    }, [commitItems]);

    const removeItem = useCallback(async (id, requestFn, { onSuccess, onError } = {}) => {
        if (pendingSetRef.current.has(id)) return;

        const index = itemsRef.current.findIndex((row) => row.id === id);
        if (index === -1) return;

        const snapshot = itemsRef.current[index];
        pendingSetRef.current.add(id);

        const nextList = itemsRef.current.filter((row) => row.id !== id);
        itemsRef.current = nextList;
        setItemsState(nextList);

        try {
            const result = await requestFn(snapshot);
            committedRef.current.delete(id);
            pendingSetRef.current.delete(id);
            onSuccess?.(result, snapshot);
        } catch (err) {
            pendingSetRef.current.delete(id);
            commitItems((prev) => {
                if (prev.some((row) => row.id === id)) return prev;
                const copy = [...prev];
                const insertAt = Math.min(index, copy.length);
                copy.splice(insertAt, 0, snapshot);
                return copy;
            });
            onError?.(err, snapshot);
        }
    }, [commitItems]);

    return { items, patchItem, removeItem };
}
