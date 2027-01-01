import { useEffect, useRef } from 'react';

const FOCUSABLE =
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const trapStack = [];
let trapSeq = 1;

export function useFocusTrap(active, { onEscape, lockScroll = true, initialFocusRef = null } = {}) {
    const containerRef = useRef(null);
    const onEscapeRef = useRef(onEscape);
    onEscapeRef.current = onEscape;

    useEffect(() => {
        if (!active) return;
        const token = trapSeq++;
        trapStack.push(token);

        const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const prevOverflow = lockScroll ? document.body.style.overflow : null;

        if (lockScroll) {
            document.body.style.overflow = 'hidden';
        }

        const focusTimer = setTimeout(() => {
            if (trapStack[trapStack.length - 1] !== token) return;
            if (initialFocusRef?.current) {
                initialFocusRef.current.focus();
                return;
            }
            const container = containerRef.current;
            if (!container) return;
            const first = container.querySelector(FOCUSABLE);
            if (first instanceof HTMLElement) {
                first.focus();
            }
        }, 10);

        const onKeyDown = (e) => {
            if (trapStack[trapStack.length - 1] !== token) return;
            if (e.key === 'Escape' && onEscapeRef.current) {
                e.stopPropagation();
                onEscapeRef.current();
                return;
            }
            if (e.key !== 'Tab') return;
            const container = containerRef.current;
            if (!container) return;
            const focusables = Array.from(container.querySelectorAll(FOCUSABLE)).filter(
                (el) => el instanceof HTMLElement && el.offsetParent !== null
            );
            if (focusables.length === 0) {
                e.preventDefault();
                return;
            }
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey) {
                if (document.activeElement === first || !container.contains(document.activeElement)) {
                    e.preventDefault();
                    last.focus();
                }
            } else if (document.activeElement === last || !container.contains(document.activeElement)) {
                e.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', onKeyDown, true);

        return () => {
            clearTimeout(focusTimer);
            document.removeEventListener('keydown', onKeyDown, true);
            const idx = trapStack.indexOf(token);
            if (idx !== -1) trapStack.splice(idx, 1);
            if (lockScroll && trapStack.length === 0) {
                document.body.style.overflow = prevOverflow || '';
            }
            if (previouslyFocused && document.contains(previouslyFocused)) {
                previouslyFocused.focus();
            }
        };
    }, [active, lockScroll, initialFocusRef]);

    return containerRef;
}
