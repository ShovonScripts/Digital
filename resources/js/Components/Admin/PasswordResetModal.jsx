import React, { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { KeyRound, Mail, X } from 'lucide-react';
import { useConfirm } from '../ConfirmDialog';
import { useFocusTrap } from '../../hooks/useFocusTrap';

export default function PasswordResetModal({ targetUser, onClose }) {
    const confirm = useConfirm();
    const trapRef = useFocusTrap(true, { onEscape: onClose });
    const { data, setData, patch, processing, errors, reset } = useForm({
        password: '',
        password_confirmation: '',
    });
    const [sendingLink, setSendingLink] = useState(false);
    const [linkError, setLinkError] = useState('');

    const handleDirectReset = (e) => {
        e.preventDefault();
        patch(`/admin/users/${targetUser.id}/password`, {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onClose();
            },
        });
    };

    const handleSendLink = async () => {
        if (!(await confirm({ title: 'Send Recovery Link', message: `Send a password recovery link email to ${targetUser.email}?`, confirmLabel: 'Send Email', tone: 'primary' }))) return;
        setLinkError('');
        setSendingLink(true);
        router.post(
            `/admin/users/${targetUser.id}/send-reset-link`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => onClose(),
                onError: (errs) => {
                    const firstKey = errs ? Object.keys(errs)[0] : null;
                    setLinkError(firstKey ? String(errs[firstKey]) : 'Failed to dispatch recovery email.');
                },
                onFinish: () => setSendingLink(false),
            }
        );
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={`Reset Password for ${targetUser.name}`}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0E1116]/75 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <div
                ref={trapRef}
                className="ndc-modal-enter w-full max-w-md bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-5 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-[#E3E6E2] pb-4">
                    <div>
                        <h2 className="font-display text-2xl text-[#0E1116]">Reset Password</h2>
                        <p className="text-[13px] text-[#47505B] mt-0.5">{targetUser.email}</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close password modal"
                        className="text-[#47505B] hover:text-[#0E1116] p-1 cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {targetUser.is_active && (
                    <div className="bg-[#F7F8F6] border border-[#E3E6E2] p-4 space-y-2.5">
                        <p className="text-[12px] font-semibold text-[#0E1116]">
                            Option 1 · Recommended Self-Service Link
                        </p>
                        <p className="text-[12px] text-[#47505B]">
                            Dispatch a time-limited, single-use branded recovery email directly to this team member.
                        </p>
                        <button
                            type="button"
                            disabled={sendingLink}
                            onClick={handleSendLink}
                            className="ndc-press inline-flex items-center gap-2 bg-white border border-[#12352C] text-[#12352C] px-4 py-2 rounded-[2px] text-[12px] font-semibold hover:bg-[#12352C] hover:text-[#F7F8F6] disabled:opacity-60 cursor-pointer"
                        >
                            <Mail className="w-3.5 h-3.5" />
                            {sendingLink ? 'Dispatching Email...' : 'Send Recovery Email'}
                        </button>
                        {linkError && <p className="text-xs text-red-700">{linkError}</p>}
                    </div>
                )}

                <form onSubmit={handleDirectReset} className="space-y-4">
                    <p className="text-[12px] font-semibold text-[#0E1116]">
                        Option 2 · Set New Password Directly
                    </p>
                    <div className="space-y-1.5">
                        <label htmlFor="rp_password" className="block text-[12px] font-semibold text-[#0E1116]">
                            New Password (min 10 chars, mixed case &amp; number)
                        </label>
                        <input
                            id="rp_password"
                            type="password"
                            required
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        {errors.password && <p className="text-xs text-red-700">{errors.password}</p>}
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor="rp_confirm" className="block text-[12px] font-semibold text-[#0E1116]">
                            Confirm New Password
                        </label>
                        <input
                            id="rp_confirm"
                            type="password"
                            required
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                    </div>

                    <div className="pt-3 border-t border-[#E3E6E2] flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="ndc-press px-4 py-2 border border-[#E3E6E2] text-[13px] rounded-[2px] cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="ndc-press inline-flex items-center gap-1.5 bg-[#0E1116] text-[#F7F8F6] px-5 py-2 rounded-[2px] text-[13px] font-semibold hover:bg-[#12352C] disabled:opacity-60 cursor-pointer"
                        >
                            <KeyRound className="w-3.5 h-3.5" />
                            {processing ? 'Updating...' : 'Set Password'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
