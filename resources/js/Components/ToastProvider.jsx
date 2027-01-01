import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { subscribeToasts, toast } from '../lib/toast';

const STYLES = {
    success: {
        box: 'bg-[#0E1116] text-[#F7F8F6] border-[#12352C] border-l-4 border-l-[#C6923A]',
        icon: <CheckCircle2 className="w-4 h-4 text-[#C6923A] shrink-0 mt-0.5" />,
    },
    error: {
        box: 'bg-[#7A231E] text-[#FFF8F7] border-[#992E28] border-l-4 border-l-[#FFD4CF]',
        icon: <AlertCircle className="w-4 h-4 text-[#FFD4CF] shrink-0 mt-0.5" />,
    },
    warning: {
        box: 'bg-[#4E3306] text-[#FFF8EB] border-[#734A08] border-l-4 border-l-[#E8B866]',
        icon: <AlertTriangle className="w-4 h-4 text-[#E8B866] shrink-0 mt-0.5" />,
    },
    info: {
        box: 'bg-[#12352C] text-[#F7F8F6] border-[#1D4E41] border-l-4 border-l-[#C6923A]',
        icon: <Info className="w-4 h-4 text-[#C6923A] shrink-0 mt-0.5" />,
    },
};

function ToastItem({ item }) {
    const [paused, setPaused] = useState(false);
    const remainingRef = useRef(item.duration);
    const startedAtRef = useRef(Date.now());

    useEffect(() => {
        if (paused || item.duration <= 0) return;
        startedAtRef.current = Date.now();
        const timer = setTimeout(() => toast.dismiss(item.id), remainingRef.current);
        return () => {
            clearTimeout(timer);
            remainingRef.current = Math.max(400, remainingRef.current - (Date.now() - startedAtRef.current));
        };
    }, [paused, item.duration, item.id]);

    const style = STYLES[item.variant] || STYLES.info;

    return (
        <div
            role={item.variant === 'error' ? 'alert' : 'status'}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className={`ndc-toast-enter pointer-events-auto w-full max-w-sm border shadow-2xl rounded-[2px] px-4 py-3 flex items-start gap-3 ${style.box}`}
        >
            {style.icon}
            <div className="flex-1 min-w-0 space-y-1.5">
                <p className="text-[13.5px] leading-snug font-medium break-words">{item.message}</p>
                {item.action?.label && typeof item.action.onClick === 'function' && (
                    <button
                        type="button"
                        onClick={() => {
                            item.action.onClick();
                            toast.dismiss(item.id);
                        }}
                        className="text-[12px] font-semibold underline text-[#D9AC5B] hover:text-white cursor-pointer"
                    >
                        {item.action.label}
                    </button>
                )}
            </div>
            <button
                type="button"
                onClick={() => toast.dismiss(item.id)}
                aria-label="Dismiss notification"
                className="p-0.5 opacity-75 hover:opacity-100 cursor-pointer shrink-0"
            >
                <X className="w-4 h-4" />
            </button>
        </div>
    );
}

export default function ToastProvider({ children }) {
    const [items, setItems] = useState([]);

    useEffect(() => {
        return subscribeToasts((event) => {
            if (event.type === 'ADD') {
                setItems((prev) => [...prev.slice(-3), event.toast]);
            } else if (event.type === 'DISMISS') {
                setItems((prev) => prev.filter((t) => t.id !== event.id));
            }
        });
    }, []);

    return (
        <>
            {children}
            <div
                aria-live="polite"
                aria-atomic="false"
                className="no-print fixed bottom-5 right-5 left-5 sm:left-auto z-[120] flex flex-col items-end gap-2.5 pointer-events-none"
            >
                {items.map((item) => (
                    <ToastItem key={item.id} item={item} />
                ))}
            </div>
        </>
    );
}
