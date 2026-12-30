import React from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';

export default function ForgotPassword() {
    const { props } = usePage();
    const flashSuccess = props.flash?.success;
    const flashError = props.flash?.error;

    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/admin/forgot-password');
    };

    return (
        <div className="min-h-screen bg-[#0E1116] text-[#F7F8F6] flex flex-col justify-between p-6 md:p-10">
            <Head title="Password Recovery | NDC Admin" />

            <div className="flex items-center justify-between">
                <Link href="/">
                    <BrandLogo variant="light" />
                </Link>
                <Link
                    href="/admin/login"
                    className="inline-flex items-center gap-2 text-[13px] text-[#A1AAB5] hover:text-white"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Sign In
                </Link>
            </div>

            <div className="w-full max-w-md mx-auto bg-white text-[#0E1116] p-8 md:p-10 border border-white/10 space-y-6">
                <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#12352C]">
                        Account Recovery
                    </p>
                    <h1 className="font-display text-3xl text-[#0E1116]">Reset your password</h1>
                    <p className="text-[14px] text-[#47505B] leading-relaxed">
                        Enter your administrator email address. If an active account exists, we will send a time-limited recovery link.
                    </p>
                </div>

                {flashSuccess && (
                    <div
                        role="status"
                        className="flex items-start gap-2.5 bg-[#EDF5F1] border border-[#B7D4C6] text-[#12352C] px-4 py-3 text-[13px] font-medium"
                    >
                        <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                        <span>{flashSuccess}</span>
                    </div>
                )}

                {flashError && (
                    <div
                        role="alert"
                        className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-3 text-[13px] font-medium"
                    >
                        {flashError}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <label htmlFor="email" className="block text-[13px] font-semibold text-[#0E1116]">
                            Administrator Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            required
                            autoFocus
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            placeholder="name@ndc-agency.co.uk"
                            className="w-full h-11 px-3.5 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        {errors.email && <p className="text-[13px] text-red-700">{errors.email}</p>}
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="ndc-press w-full inline-flex items-center justify-center gap-2 bg-[#12352C] text-[#F7F8F6] h-11 rounded-[2px] text-[14px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                    >
                        {processing ? 'Sending Recovery Link...' : 'Send Reset Link'}
                        <ArrowRight className="w-4 h-4" />
                    </button>
                </form>

                <div className="pt-2 border-t border-[#E3E6E2] text-center">
                    <Link
                        href="/admin/login"
                        className="text-[13px] font-medium text-[#12352C] hover:underline"
                    >
                        Remembered your password? Return to sign in
                    </Link>
                </div>
            </div>

            <p className="text-center text-[12px] text-[#A1AAB5]">
                NASIR DIGITAL CONSULTANCY LIMITED · Company No. 15349586
            </p>
        </div>
    );
}
