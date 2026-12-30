import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export default function OptimisticNotice({ notice, onDismiss }) {
    if (!notice?.message) return null;

    const isError = notice.type === 'error';

    return (
        <div
            role={isError ? 'alert' : 'status'}
            aria-live={isError ? 'assertive' : 'polite'}
            className={`flex items-center justify-between gap-3 px-4 py-3 text-[13.5px] font-medium border ${
                isError
                    ? 'bg-[#FDF4F3] border-[#E5B8B4] text-[#7A231E]'
                    : 'bg-[#EDF5F1] border-[#B7D4C6] text-[#12352C]'
            }`}
        >
            <div className="flex items-center gap-2.5 min-w-0">
                {isError ? (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span className="truncate sm:whitespace-normal">{notice.message}</span>
            </div>
            {onDismiss && (
                <button
                    type="button"
                    onClick={onDismiss}
                    aria-label="Dismiss notification"
                    className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                >
                    <X className="w-4 h-4" />
                </button>
            )}
        </div>
    );
}
