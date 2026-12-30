import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { X } from 'lucide-react';

export default function UserFormModal({ mode, targetUser, roles, isSelf, isLastSuperAdmin, onClose }) {
    const isEdit = mode === 'edit';
    const { data, setData, post, patch, processing, errors } = useForm(
        isEdit
            ? {
                  name: targetUser.name || '',
                  email: targetUser.email || '',
                  role: targetUser.role || 'editor',
                  is_active: Boolean(targetUser.is_active),
              }
            : {
                  name: '',
                  email: '',
                  role: 'consultant',
                  is_active: true,
                  password: '',
                  password_confirmation: '',
              }
    );

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (isEdit) {
            patch(`/admin/users/${targetUser.id}`, {
                preserveScroll: true,
                onSuccess: () => onClose(),
            });
        } else {
            post('/admin/users', {
                preserveScroll: true,
                onSuccess: () => onClose(),
            });
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={isEdit ? 'Edit Team Member' : 'Add Team Member'}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0E1116]/75 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <div
                className="ndc-modal-enter w-full max-w-lg bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-5 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-[#E3E6E2] pb-4">
                    <div>
                        <h2 className="font-display text-2xl text-[#0E1116]">
                            {isEdit ? 'Edit Team Member' : 'Add Team Member'}
                        </h2>
                        <p className="text-[13px] text-[#47505B] mt-0.5">
                            {isEdit
                                ? 'Update profile details, role permissions, or account status.'
                                : 'Provision a role-scoped administrator account for NDC Command Desk.'}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="text-[#47505B] hover:text-[#0E1116] p-1 cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <label htmlFor="u_name" className="block text-[12px] font-semibold text-[#0E1116]">
                            Full Name *
                        </label>
                        <input
                            id="u_name"
                            type="text"
                            required
                            autoFocus
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        {errors.name && <p className="text-xs text-red-700">{errors.name}</p>}
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="u_email" className="block text-[12px] font-semibold text-[#0E1116]">
                            Work Email *
                        </label>
                        <input
                            id="u_email"
                            type="email"
                            required
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                        />
                        {errors.email && <p className="text-xs text-red-700">{errors.email}</p>}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label htmlFor="u_role" className="block text-[12px] font-semibold text-[#0E1116]">
                                Access Role *
                            </label>
                            <select
                                id="u_role"
                                value={data.role}
                                disabled={isEdit && isLastSuperAdmin}
                                onChange={(e) => setData('role', e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px] disabled:bg-[#F7F8F6] disabled:text-[#47505B]"
                            >
                                {Object.entries(roles).map(([key, label]) => (
                                    <option key={key} value={key}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                            {isEdit && isLastSuperAdmin && (
                                <p className="text-[11px] text-[#47505B]">
                                    Protected: last active Super Admin.
                                </p>
                            )}
                            {errors.role && <p className="text-xs text-red-700">{errors.role}</p>}
                        </div>

                        <div className="space-y-1.5 flex flex-col justify-end pb-1">
                            <label className="flex items-center gap-2.5 text-[13px] font-medium text-[#0E1116] cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={data.is_active}
                                    disabled={isEdit && (isSelf || isLastSuperAdmin)}
                                    onChange={(e) => setData('is_active', e.target.checked)}
                                />
                                <span>Account Active</span>
                            </label>
                            {isEdit && isSelf && (
                                <p className="text-[11px] text-[#47505B]">
                                    Self-deactivation is disabled.
                                </p>
                            )}
                            {errors.is_active && <p className="text-xs text-red-700">{errors.is_active}</p>}
                        </div>
                    </div>

                    {!isEdit && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                            <div className="space-y-1.5">
                                <label htmlFor="u_password" className="block text-[12px] font-semibold text-[#0E1116]">
                                    Initial Password *
                                </label>
                                <input
                                    id="u_password"
                                    type="password"
                                    required
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    placeholder="Min 10 chars, A-z & 0-9"
                                    className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                                />
                                {errors.password && <p className="text-xs text-red-700">{errors.password}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <label htmlFor="u_password_confirm" className="block text-[12px] font-semibold text-[#0E1116]">
                                    Confirm Password *
                                </label>
                                <input
                                    id="u_password_confirm"
                                    type="password"
                                    required
                                    value={data.password_confirmation}
                                    onChange={(e) => setData('password_confirmation', e.target.value)}
                                    className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[2px] text-[14px]"
                                />
                            </div>
                        </div>
                    )}

                    <div className="pt-4 border-t border-[#E3E6E2] flex items-center justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="ndc-press px-4 py-2.5 border border-[#E3E6E2] text-[13px] font-medium rounded-[2px] cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="ndc-press bg-[#12352C] text-[#F7F8F6] px-6 py-2.5 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                        >
                            {processing ? 'Saving...' : isEdit ? 'Save Account Changes' : 'Create Account'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
