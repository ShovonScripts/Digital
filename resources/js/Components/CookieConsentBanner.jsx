import React, { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';
import { Cookie, X } from 'lucide-react';

const COOKIE_NAME = 'ndc_cookie_consent';

function getConsentCookie() {
    if (typeof document === 'undefined') return null;
    const match = document.cookie
        .split(';')
        .map((c) => c.trim())
        .find((c) => c.startsWith(`${COOKIE_NAME}=`));
    return match ? match.split('=')[1] : null;
}

function setConsentCookie(value) {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${COOKIE_NAME}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}

function clearGaCookies() {
    document.cookie.split(';').forEach((entry) => {
        const name = entry.trim().split('=')[0];
        if (name === '_ga' || name.startsWith('_ga_')) {
            document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
        }
    });
}

export default function CookieConsentBanner({ ga4Configured = false, forceOpen = false, onClose = null }) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (forceOpen) {
            setVisible(true);
            return;
        }
        if (!ga4Configured) {
            setVisible(false);
            return;
        }
        const current = getConsentCookie();
        setVisible(current !== 'accepted' && current !== 'rejected');
    }, [ga4Configured, forceOpen]);

    if (!visible) return null;

    const accept = () => {
        const prev = getConsentCookie();
        setConsentCookie('accepted');
        setVisible(false);
        if (onClose) onClose();
        if (ga4Configured && prev !== 'accepted') {
            window.location.reload();
        }
    };

    const reject = () => {
        const prev = getConsentCookie();
        setConsentCookie('rejected');
        clearGaCookies();
        setVisible(false);
        if (onClose) onClose();
        if (ga4Configured && prev === 'accepted') {
            window.location.reload();
        }
    };

    return (
        <div
            role="dialog"
            aria-label="Cookie Preferences"
            className="fixed bottom-4 inset-x-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md z-[85] bg-obsidian text-[#F7F8F6] border border-white/15 shadow-2xl p-5 space-y-4"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-brass">
                    <Cookie className="w-4 h-4 shrink-0" />
                    <span>Privacy &amp; Cookies</span>
                </div>
                <button
                    type="button"
                    aria-label="Close and keep essential cookies only"
                    onClick={reject}
                    className="text-[#A1AAB5] hover:text-white cursor-pointer"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
            <p className="text-[13px] leading-relaxed text-[#D1D7DF]">
                We use essential cookies to keep this site secure. Optional Google Analytics cookies stay off unless you explicitly accept under UK GDPR &amp; PECR. Read our{' '}
                <Link href="/legal/privacy" className="text-brass-soft underline">
                    Privacy Policy
                </Link>
                .
            </p>
            <div className="flex flex-wrap gap-2.5">
                <button
                    type="button"
                    onClick={accept}
                    className="ndc-press flex-1 px-4 py-2 bg-brass text-obsidian text-[12.5px] font-semibold rounded-[2px] hover:bg-brass-soft cursor-pointer"
                >
                    Accept Analytics
                </button>
                <button
                    type="button"
                    onClick={reject}
                    className="ndc-press flex-1 px-4 py-2 border border-white/25 text-[#F7F8F6] text-[12.5px] font-medium rounded-[2px] hover:bg-white/10 cursor-pointer"
                >
                    Essential Only
                </button>
            </div>
        </div>
    );
}
