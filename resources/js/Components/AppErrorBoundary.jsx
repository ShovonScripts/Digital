import React from 'react';
import { AlertCircle, RotateCcw, X } from 'lucide-react';
import { reportClientError } from '../lib/errorReporter';

export default class AppErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
        this.handleReset = this.handleReset.bind(this);
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, info) {
        const component = (info?.componentStack || '').trim().split('\n')[0] || '';
        reportClientError({
            source: 'react_boundary',
            error,
            component,
        });
    }

    handleReset() {
        this.setState({ hasError: false, error: null });
    }

    render() {
        if (!this.state.hasError) {
            return this.props.children;
        }

        return (
            <div
                role="alert"
                className="min-h-screen bg-[#F7F8F6] text-[#0E1116] flex items-center justify-center p-6"
            >
                <div className="w-full max-w-lg bg-white border border-[#E3E6E2] p-8 md:p-10 space-y-5 shadow-sm">
                    <div className="w-11 h-11 rounded-[2px] bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] flex items-center justify-center">
                        <AlertCircle className="w-5 h-5" />
                    </div>
                    <div className="space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C6923A]">
                            Display Recovery
                        </p>
                        <h1 className="font-display text-3xl text-[#0E1116]">
                            Something interrupted this view.
                        </h1>
                        <p className="text-[14.5px] text-[#47505B] leading-relaxed">
                            A required interface module could not load — often caused by a brief network interruption or a recent update. Try retrying or reloading the page.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                            type="button"
                            onClick={this.handleReset}
                            className="ndc-press inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#12352C] text-[#F7F8F6] text-[13px] font-semibold rounded-[2px] cursor-pointer"
                        >
                            <RotateCcw className="w-4 h-4" />
                            Try Again
                        </button>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="ndc-press px-5 py-2.5 border border-[#E3E6E2] text-[#0E1116] text-[13px] font-semibold rounded-[2px] hover:border-[#0E1116] cursor-pointer"
                        >
                            Reload Page
                        </button>
                        <a
                            href="/"
                            className="text-[13px] font-semibold text-[#12352C] hover:underline px-2"
                        >
                            Return Home
                        </a>
                    </div>
                </div>
            </div>
        );
    }
}

export class ModalErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error, info) {
        const component = (info?.componentStack || '').trim().split('\n')[0] || '';
        reportClientError({
            source: 'react_modal_boundary',
            error,
            component,
        });
    }

    render() {
        if (!this.state.hasError) {
            return this.props.children;
        }

        const isDark = this.props.tone === 'dark';

        return (
            <div
                role="alert"
                className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0E1116]/75 backdrop-blur-sm p-4"
                onClick={this.props.onClose}
            >
                <div
                    className={`w-full max-w-md border p-6 space-y-4 shadow-2xl ${
                        isDark
                            ? 'bg-[#0E1116] border-white/15 text-[#F7F8F6]'
                            : 'bg-white border-[#E3E6E2] text-[#0E1116]'
                    }`}
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                            <AlertCircle className="w-5 h-5 text-[#C6923A] shrink-0" />
                            <h2 className="font-display text-xl">Unable to open dialog</h2>
                        </div>
                        {this.props.onClose && (
                            <button
                                type="button"
                                onClick={this.props.onClose}
                                aria-label="Close dialog"
                                className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                    <p className={`text-[13.5px] leading-relaxed ${isDark ? 'text-[#A1AAB5]' : 'text-[#47505B]'}`}>
                        The dialog module failed to load. Check your connection and try again.
                    </p>
                    <div className="flex justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={() => this.setState({ hasError: false })}
                            className="ndc-press inline-flex items-center gap-1.5 px-4 py-2 bg-[#12352C] text-[#F7F8F6] text-[12.5px] font-semibold rounded-[2px] cursor-pointer"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Retry
                        </button>
                        {this.props.onClose && (
                            <button
                                type="button"
                                onClick={this.props.onClose}
                                className={`ndc-press px-4 py-2 border text-[12.5px] font-semibold rounded-[2px] cursor-pointer ${
                                    isDark ? 'border-white/20 text-[#F7F8F6]' : 'border-[#E3E6E2] text-[#0E1116]'
                                }`}
                            >
                                Close
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }
}
