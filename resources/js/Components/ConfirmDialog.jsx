import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';

const ConfirmContext = createContext(null);

export function useConfirm() {
    const ctx = useContext(ConfirmContext);
    if (!ctx) {
        return (options) =>
            Promise.resolve(
                typeof window !== 'undefined'
                    ? window.confirm(typeof options === 'string' ? options : options?.message || 'Are you sure?')
                    : false
            );
    }
    return ctx;
}

export function ConfirmDialogProvider({ children }) {
    const [state, setState] = useState(null);
    const resolverRef = useRef(null);
    const cancelBtnRef = useRef(null);

    const confirm = useCallback((options) => {
        const config =
            typeof options === 'string'
                ? { message: options }
                : options || {};
        return new Promise((resolve) => {
            resolverRef.current = resolve;
            setState({
                title: config.title || 'Please Confirm',
                message: config.message || 'Are you sure you want to continue?',
                confirmLabel: config.confirmLabel || 'Confirm',
                cancelLabel: config.cancelLabel || 'Cancel',
                tone: config.tone || 'danger',
            });
        });
    }, []);

    const close = useCallback((result) => {
        const fn = resolverRef.current;
        resolverRef.current = null;
        setState(null);
        if (fn) fn(result);
    }, []);

    const containerRef = useFocusTrap(Boolean(state), {
        onEscape: () => close(false),
        initialFocusRef: cancelBtnRef,
    });

    return (
        <ConfirmContext.Provider value={confirm}>
            {children}
            {state && (
                <div
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="ndc-confirm-title"
                    aria-describedby="ndc-confirm-desc"
                    className="no-print fixed inset-0 z-[130] bg-[#0E1116]/75 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={() => close(false)}
                >
                    <div
                        ref={containerRef}
                        className="ndc-modal-enter w-full max-w-md bg-white border border-[#E3E6E2] shadow-2xl rounded-[2px] overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-6 py-5 flex items-start gap-4">
                            <div
                                className={`w-10 h-10 rounded-[2px] flex items-center justify-center shrink-0 ${
                                    state.tone === 'danger'
                                        ? 'bg-[#FDF4F3] text-[#7A231E] border border-[#E5B8B4]'
                                        : 'bg-[#EDF5F1] text-[#12352C] border border-[#B7D4C6]'
                                }`}
                            >
                                <AlertTriangle className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0 space-y-1.5">
                                <h2 id="ndc-confirm-title" className="font-display text-xl text-[#0E1116]">
                                    {state.title}
                                </h2>
                                <p id="ndc-confirm-desc" className="text-[14px] leading-relaxed text-[#47505B]">
                                    {state.message}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => close(false)}
                                aria-label="Close confirmation dialog"
                                className="p-1 text-[#5B6470] hover:text-[#0E1116] cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="px-6 py-4 bg-[#F7F8F6] border-t border-[#E3E6E2] flex items-center justify-end gap-3">
                            <button
                                ref={cancelBtnRef}
                                type="button"
                                onClick={() => close(false)}
                                className="ndc-press px-4 py-2 border border-[#E3E6E2] bg-white hover:border-[#0E1116]/40 text-[13px] font-medium text-[#0E1116] rounded-[2px] cursor-pointer"
                            >
                                {state.cancelLabel}
                            </button>
                            <button
                                type="button"
                                onClick={() => close(true)}
                                className={`ndc-press px-4 py-2 text-[13px] font-semibold rounded-[2px] cursor-pointer ${
                                    state.tone === 'danger'
                                        ? 'bg-[#992E28] text-white hover:bg-[#7A231E]'
                                        : 'bg-[#12352C] text-[#F7F8F6] hover:bg-[#0D2821]'
                                }`}
                            >
                                {state.confirmLabel}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </ConfirmContext.Provider>
    );
}
