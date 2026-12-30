import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import { Save, KeyRound } from 'lucide-react';
import AdminLayout from './AdminLayout';

export default function Account({ account = {} }) {
    const profileForm = useForm({
        name: account.name || '',
        email: account.email || '',
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const saveProfile = (e) => {
        e.preventDefault();
        profileForm.patch('/admin/account/profile', { preserveScroll: true });
    };

    const savePassword = (e) => {
        e.preventDefault();
        passwordForm.patch('/admin/account/password', {
            preserveScroll: true,
            onSuccess: () => passwordForm.reset(),
        });
    };

    return (
        <AdminLayout
            title="Account & Security"
            subtitle="Manage your administrator profile and rotate your password securely."
        >
            <Head title="Account & Security | NDC Admin" />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <form onSubmit={saveProfile} className="bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-5">
                    <div className="border-b border-[#E3E6E2] pb-3 flex items-center justify-between">
                        <h2 className="font-display text-2xl text-[#0E1116]">Profile Details</h2>
                        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#C6923A]">
                            {(account.role || 'admin').replace('_', ' ')}
                        </span>
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="acc_name" className="block text-[12px] font-semibold text-[#0E1116]">
                            Full Name
                        </label>
                        <input
                            id="acc_name"
                            type="text"
                            required
                            value={profileForm.data.name}
                            onChange={(e) => profileForm.setData('name', e.target.value)}
                            className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        {profileForm.errors.name && (
                            <p className="text-xs text-red-700">{profileForm.errors.name}</p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="acc_email" className="block text-[12px] font-semibold text-[#0E1116]">
                            Administrator Email
                        </label>
                        <input
                            id="acc_email"
                            type="email"
                            required
                            value={profileForm.data.email}
                            onChange={(e) => profileForm.setData('email', e.target.value)}
                            className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        {profileForm.errors.email && (
                            <p className="text-xs text-red-700">{profileForm.errors.email}</p>
                        )}
                    </div>

                    {account.last_login_at && (
                        <p className="text-[12px] text-[#47505B]">
                            Last sign-in: {account.last_login_at} UTC
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={profileForm.processing}
                        className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                    >
                        <Save className="w-4 h-4" />
                        {profileForm.processing ? 'Saving...' : 'Save Profile'}
                    </button>
                </form>

                <form onSubmit={savePassword} className="bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-5">
                    <div className="border-b border-[#E3E6E2] pb-3">
                        <h2 className="font-display text-2xl text-[#0E1116]">Change Password</h2>
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="current_password" className="block text-[12px] font-semibold text-[#0E1116]">
                            Current Password
                        </label>
                        <input
                            id="current_password"
                            type="password"
                            required
                            value={passwordForm.data.current_password}
                            onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                            className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        {passwordForm.errors.current_password && (
                            <p className="text-xs text-red-700">{passwordForm.errors.current_password}</p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="new_password" className="block text-[12px] font-semibold text-[#0E1116]">
                            New Password (min 10 chars, mixed case &amp; number)
                        </label>
                        <input
                            id="new_password"
                            type="password"
                            required
                            value={passwordForm.data.password}
                            onChange={(e) => passwordForm.setData('password', e.target.value)}
                            className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        {passwordForm.errors.password && (
                            <p className="text-xs text-red-700">{passwordForm.errors.password}</p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="password_confirmation" className="block text-[12px] font-semibold text-[#0E1116]">
                            Confirm New Password
                        </label>
                        <input
                            id="password_confirmation"
                            type="password"
                            required
                            value={passwordForm.data.password_confirmation}
                            onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                            className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={passwordForm.processing}
                        className="ndc-press inline-flex items-center gap-2 bg-[#0E1116] text-[#F7F8F6] px-5 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#12352C] disabled:opacity-60 cursor-pointer"
                    >
                        <KeyRound className="w-4 h-4" />
                        {passwordForm.processing ? 'Updating...' : 'Update Password'}
                    </button>
                </form>
            </div>
        </AdminLayout>
    );
}
