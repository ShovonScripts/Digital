import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, KeyRound } from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';

export default function ResetPassword({ token = '', email = '' }) {
    const { data, setData, post, processing, errors } = useForm({
        token,
        email,
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/admin/reset-password');
    };

    return (
        <div className="min-h-screen bg-[#0E1116] text-[#F7F8F6] flex flex-col justify-between p-6 md:p-10">
            <Head title="Set New Password | NDC Admin" />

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
                        Secure Recovery
                    </p>
                    <h1 className="font-display text-3xl text-[#0E1116]">Set a new password</h1>
                    <p className="text-[14px] text-[#47505B] leading-relaxed">
                        Choose a strong password (at least 10 characters, mixed upper/lowercase letters, and at least one number).
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <label htmlFor="email" className="block text-[13px] font-semibold text-[#0E1116]">
                            Administrator Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            required
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            className="w-full h-11 px-3.5 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        {errors.email && <p className="text-[13px] text-red-700">{errors.email}</p>}
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="password" className="block text-[13px] font-semibold text-[#0E1116]">
                            New Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            required
                            autoFocus
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className="w-full h-11 px-3.5 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        {errors.password && <p className="text-[13px] text-red-700">{errors.password}</p>}
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="password_confirmation" className="block text-[13px] font-semibold text-[#0E1116]">
                            Confirm New Password
                        </label>
                        <input
                            id="password_confirmation"
                            type="password"
                            required
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            className="w-full h-11 px-3.5 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                    </div>

                    {errors.token && <p className="text-[13px] text-red-700">{errors.token}</p>}

                    <button
                        type="submit"
                        disabled={processing}
                        className="ndc-press w-full inline-flex items-center justify-center gap-2 bg-[#12352C] text-[#F7F8F6] h-11 rounded-[2px] text-[14px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                    >
                        <KeyRound className="w-4 h-4" />
                        {processing ? 'Updating Password...' : 'Reset Password'}
                    </button>
                </form>

                <div className="pt-2 border-t border-[#E3E6E2] text-center">
                    <Link
                        href="/admin/forgot-password"
                        className="text-[13px] font-medium text-[#47505B] hover:text-[#0E1116] hover:underline"
                    >
                        Link expired? Request a fresh recovery link
                    </Link>
                </div>
            </div>

            <p className="text-center text-[12px] text-[#A1AAB5]">
                NASIR DIGITAL CONSULTANCY LIMITED · Company No. 15349586
            </p>
        </div>
    );
}
