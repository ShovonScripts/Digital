import React from 'react';
import { useForm } from '@inertiajs/react';
import { ArrowRight, MailCheck } from 'lucide-react';

export default function NewsletterSignup({ sourcePath = '/insights' }) {
    const form = useForm({
        email: '',
        source_path: sourcePath,
        website_fax: '',
    });

    const submit = (e) => {
        e.preventDefault();
        form.post('/newsletter/subscribe', {
            preserveScroll: true,
            onSuccess: () => form.reset('email'),
        });
    };

    return (
        <div className="bg-white border border-[#E3E6E2] p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-lg">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-forest">
                    <MailCheck className="w-3.5 h-3.5 text-brass" />
                    Executive Dispatch
                </p>
                <h2 className="font-display text-2xl text-[#0E1116]">Receive new briefings directly.</h2>
                <p className="text-[13.5px] text-[#47505B]">
                    Double opt-in email summary when we publish new strategy, brand, engineering, or growth briefs. Unsubscribe in one click.
                </p>
            </div>

            <form onSubmit={submit} className="w-full md:w-auto flex flex-col sm:flex-row gap-2.5">
                <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.data.website_fax}
                    onChange={(e) => form.setData('website_fax', e.target.value)}
                    className="hidden"
                    aria-hidden="true"
                />
                <input
                    type="email"
                    required
                    value={form.data.email}
                    onChange={(e) => form.setData('email', e.target.value)}
                    placeholder="you@company.co.uk"
                    aria-label="Work email for newsletter"
                    className="h-11 px-4 min-w-[240px] border border-[#D4D9D5] bg-[#F7F8F6] rounded-[2px] text-[14px] text-[#0E1116]"
                />
                <button
                    type="submit"
                    disabled={form.processing}
                    className="ndc-press inline-flex items-center justify-center gap-2 h-11 px-5 bg-forest text-[#F7F8F6] text-[13.5px] font-semibold rounded-[2px] hover:bg-forest-deep disabled:opacity-60 cursor-pointer shrink-0"
                >
                    {form.processing ? 'Sending...' : 'Subscribe'}
                    <ArrowRight className="w-4 h-4" />
                </button>
                {(form.errors.email || form.errors.website_fax) && (
                    <p className="text-xs text-[#7A231E] sm:col-span-2">{form.errors.email || form.errors.website_fax}</p>
                )}
            </form>
        </div>
    );
}
