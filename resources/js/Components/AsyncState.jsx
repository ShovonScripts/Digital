import React from 'react';
import { AlertCircle, RotateCcw, X } from 'lucide-react';

export function ErrorBanner({ message, onRetry, onDismiss }) {
    if (!message) return null;

    return (
        <div
            role="alert"
            aria-live="assertive"
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13.5px] font-medium border bg-[#FDF4F3] border-[#E5B8B4] text-[#7A231E]"
        >
            <div className="flex items-center gap-2.5 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{message}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
                {onRetry && (
                    <button
                        type="button"
                        onClick={onRetry}
                        className="ndc-press inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-[#E5B8B4] text-[#7A231E] text-[12px] font-semibold rounded-[2px] hover:bg-[#FCEAE8] cursor-pointer"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Retry
                    </button>
                )}
                {onDismiss && (
                    <button
                        type="button"
                        onClick={onDismiss}
                        aria-label="Dismiss error"
                        className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>
        </div>
    );
}

export function EmptyState({ icon: Icon, title, description, actionLabel, onAction }) {
    return (
        <div className="bg-white border border-[#E3E6E2] p-12 text-center space-y-3">
            {Icon && <Icon className="w-8 h-8 text-[#C6923A] mx-auto" />}
            <h3 className="font-display text-2xl text-[#0E1116]">{title}</h3>
            {description && (
                <p className="text-[14px] text-[#5B6470] max-w-md mx-auto leading-relaxed">{description}</p>
            )}
            {actionLabel && onAction && (
                <div className="pt-2">
                    <button
                        type="button"
                        onClick={onAction}
                        className="ndc-press px-4 py-2 bg-[#12352C] text-[#F7F8F6] text-[13px] font-semibold rounded-[2px] hover:bg-[#0D2821] cursor-pointer"
                    >
                        {actionLabel}
                    </button>
                </div>
            )}
        </div>
    );
}
