import React, { useEffect, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Search, UserPlus, Edit3, KeyRound, Mail, Power, X, ShieldCheck } from 'lucide-react';
import AdminLayout from './AdminLayout';

const ROLE_BADGES = {
    super_admin: 'bg-[#12352C] text-[#F7F8F6] border-[#12352C]',
    consultant: 'bg-[#EEF3FB] text-[#1D4E89] border-[#C7D9F2]',
    editor: 'bg-[#F7F8F6] text-[#47505B] border-[#D3D7D2]',
};

function UserFormModal({ mode, targetUser, roles, isSelf, isLastSuperAdmin, onClose }) {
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

function PasswordResetModal({ targetUser, onClose }) {
    const { data, setData, patch, processing, errors, reset } = useForm({
        password: '',
        password_confirmation: '',
    });
    const [sendingLink, setSendingLink] = useState(false);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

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

    const handleSendLink = () => {
        if (!window.confirm(`Send a password recovery link email to ${targetUser.email}?`)) return;
        setSendingLink(true);
        router.post(
            `/admin/users/${targetUser.id}/send-reset-link`,
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setSendingLink(false);
                    onClose();
                },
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

export default function Users({
    users = { data: [], links: [], total: 0 },
    roles = {},
    stats = {},
    filters = {},
}) {
    const { props } = usePage();
    const currentUser = props.auth?.user;
    const pageErrors = props.errors || {};

    const [search, setSearch] = useState(filters.search || '');
    const [roleFilter, setRoleFilter] = useState(filters.role || 'all');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [modalState, setModalState] = useState({ type: null, user: null });

    const rows = users.data || [];
    const links = users.links || [];

    const applyFilters = (nextSearch, nextRole, nextStatus) => {
        router.get(
            '/admin/users',
            {
                search: nextSearch,
                role: nextRole,
                status: nextStatus,
            },
            { preserveState: true, replace: true }
        );
    };

    const handleToggleStatus = (member) => {
        const actionLabel = member.is_active ? 'deactivate' : 'activate';
        const note = member.is_active
            ? ' Their active sessions will be revoked immediately.'
            : ' They will regain Command Desk access according to their assigned role.';
        if (!window.confirm(`Are you sure you want to ${actionLabel} ${member.name} (${member.email})?${note}`)) {
            return;
        }
        router.patch(`/admin/users/${member.id}/status`, {}, { preserveScroll: true });
    };

    const isLastSuperAdmin = (member) =>
        member.role === 'super_admin' && member.is_active && (stats.active_super_admins ?? 0) <= 1;

    return (
        <AdminLayout
            title="Team Management"
            subtitle="Provision role-scoped staff accounts, manage access status, and dispatch secure password recoveries."
        >
            <Head title="Team Management | NDC Admin" />

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E3E6E2] p-5 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#47505B]">Total Accounts</p>
                    <p className="font-display text-3xl text-[#0E1116]">{stats.total ?? 0}</p>
                </div>
                <div className="bg-white border border-[#E3E6E2] p-5 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#47505B]">Active Staff</p>
                    <p className="font-display text-3xl text-[#12352C]">{stats.active ?? 0}</p>
                </div>
                <div className="bg-white border border-[#E3E6E2] p-5 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#47505B]">Active Super Admins</p>
                    <p className="font-display text-3xl text-[#0E1116]">{stats.active_super_admins ?? 0}</p>
                </div>
                <div className="bg-white border border-[#E3E6E2] p-5 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#47505B]">Deactivated</p>
                    <p className="font-display text-3xl text-[#7A231E]">{stats.inactive ?? 0}</p>
                </div>
            </div>

            {(pageErrors.status || pageErrors.role || pageErrors.is_active) && (
                <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-3 text-[13px] font-medium">
                    {pageErrors.status || pageErrors.role || pageErrors.is_active}
                </div>
            )}

            {/* Controls Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters(search, roleFilter, statusFilter);
                        }}
                        className="relative w-full sm:w-56"
                    >
                        <Search className="w-4 h-4 text-[#47505B] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search name or email..."
                            aria-label="Search team members"
                            className="w-full h-10 pl-9 pr-3 bg-white border border-[#E3E6E2] rounded-[2px] text-[13px]"
                        />
                    </form>

                    <select
                        aria-label="Filter by role"
                        value={roleFilter}
                        onChange={(e) => {
                            setRoleFilter(e.target.value);
                            applyFilters(search, e.target.value, statusFilter);
                        }}
                        className="h-10 px-3 bg-white border border-[#E3E6E2] rounded-[2px] text-[13px]"
                    >
                        <option value="all">All Roles</option>
                        {Object.entries(roles).map(([key, label]) => (
                            <option key={key} value={key}>
                                {label}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Filter by status"
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(e.target.value);
                            applyFilters(search, roleFilter, e.target.value);
                        }}
                        className="h-10 px-3 bg-white border border-[#E3E6E2] rounded-[2px] text-[13px]"
                    >
                        <option value="all">All Statuses</option>
                        <option value="active">Active Only</option>
                        <option value="inactive">Deactivated</option>
                    </select>
                </div>

                <button
                    type="button"
                    onClick={() => setModalState({ type: 'create', user: null })}
                    className="ndc-press inline-flex items-center justify-center gap-2 bg-[#12352C] text-[#F7F8F6] px-5 h-10 rounded-[2px] text-[13px] font-semibold hover:bg-[#0D2821] cursor-pointer shrink-0"
                >
                    <UserPlus className="w-4 h-4" />
                    Add Team Member
                </button>
            </div>

            {/* Responsive Team Table */}
            <div className="bg-white border border-[#E3E6E2] overflow-hidden">
                {rows.length === 0 ? (
                    <div className="p-12 text-center space-y-2">
                        <p className="font-display text-2xl text-[#0E1116]">No matching team accounts</p>
                        <p className="text-[14px] text-[#47505B]">
                            Adjust the search or role filter, or add a new team member.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-[13px]">
                            <thead>
                                <tr className="border-b border-[#E3E6E2] bg-[#F7F8F6] text-[11px] uppercase tracking-[0.06em] text-[#47505B]">
                                    <th className="py-3 px-4 font-semibold">Team Member</th>
                                    <th className="py-3 px-4 font-semibold">Role</th>
                                    <th className="py-3 px-4 font-semibold">Status</th>
                                    <th className="py-3 px-4 font-semibold">Activity</th>
                                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E3E6E2]">
                                {rows.map((member) => {
                                    const selfRow = currentUser?.id === member.id;
                                    const protectedSuper = isLastSuperAdmin(member);
                                    const disableToggle = (selfRow && member.is_active) || protectedSuper;

                                    return (
                                        <tr key={member.id} className="hover:bg-[#F7F8F6]">
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-semibold text-[14px] text-[#0E1116]">{member.name}</span>
                                                    {selfRow && (
                                                        <span className="text-[10px] font-semibold uppercase tracking-[0.08em] px-1.5 py-0.5 bg-[#ECEEEB] text-[#12352C] rounded-[2px]">
                                                            You
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-[12px] text-[#47505B] mt-0.5">{member.email}</p>
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <span
                                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold border rounded-[2px] whitespace-nowrap ${
                                                        ROLE_BADGES[member.role] || ROLE_BADGES.editor
                                                    }`}
                                                >
                                                    {member.role === 'super_admin' && (
                                                        <ShieldCheck className="w-3 h-3 text-[#C6923A] shrink-0" />
                                                    )}
                                                    {roles[member.role] || member.role}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <span className="inline-flex items-center gap-2 text-[13px] font-medium">
                                                    <span
                                                        className={`w-2 h-2 rounded-full ${
                                                            member.is_active ? 'bg-[#12352C]' : 'bg-[#B91C1C]'
                                                        }`}
                                                    />
                                                    <span className={member.is_active ? 'text-[#0E1116]' : 'text-[#7A231E]'}>
                                                        {member.is_active ? 'Active' : 'Inactive'}
                                                    </span>
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-[12px] text-[#47505B] whitespace-nowrap">
                                                <p className="text-[#0E1116]">
                                                    {member.last_login_at
                                                        ? `Last login: ${new Date(member.last_login_at).toLocaleDateString('en-GB')}`
                                                        : 'Never signed in'}
                                                </p>
                                                <p className="text-[11px] text-[#6E7781] mt-0.5">
                                                    Created {member.created_at ? new Date(member.created_at).toLocaleDateString('en-GB') : '—'}
                                                </p>
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setModalState({ type: 'edit', user: member })}
                                                        className="ndc-press inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#E3E6E2] bg-white hover:border-[#12352C] text-[12px] font-semibold text-[#0E1116] rounded-[2px] cursor-pointer"
                                                    >
                                                        <Edit3 className="w-3.5 h-3.5" />
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setModalState({ type: 'password', user: member })}
                                                        aria-label={`Reset password for ${member.email}`}
                                                        className="ndc-press inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#E3E6E2] bg-white hover:border-[#12352C] text-[12px] font-semibold text-[#0E1116] rounded-[2px] cursor-pointer"
                                                    >
                                                        <KeyRound className="w-3.5 h-3.5" />
                                                        Reset
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={disableToggle}
                                                        title={
                                                            selfRow && member.is_active
                                                                ? 'Cannot deactivate your own account'
                                                                : protectedSuper
                                                                  ? 'Cannot deactivate the last active Super Admin'
                                                                  : member.is_active
                                                                    ? 'Deactivate account'
                                                                    : 'Activate account'
                                                        }
                                                        onClick={() => handleToggleStatus(member)}
                                                        className={`ndc-press inline-flex items-center gap-1 px-2.5 py-1.5 border text-[12px] font-semibold rounded-[2px] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                                                            member.is_active
                                                                ? 'border-[#E5B8B4] text-[#7A231E] hover:bg-[#FDF4F3]'
                                                                : 'border-[#B7D4C6] text-[#12352C] hover:bg-[#EDF5F1]'
                                                        }`}
                                                    >
                                                        <Power className="w-3.5 h-3.5" />
                                                        {member.is_active ? 'Deactivate' : 'Activate'}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {links.length > 3 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {links.map((link, idx) => {
                        const cleanLabel = String(link.label || '')
                            .replace(/&laquo;/g, '«')
                            .replace(/&raquo;/g, '»')
                            .replace(/&amp;/g, '&');
                        return link.url ? (
                            <Link
                                key={idx}
                                href={link.url}
                                preserveScroll
                                className={`px-3 py-1.5 text-[12px] border rounded-[2px] ${
                                    link.active
                                        ? 'bg-[#12352C] text-white border-[#12352C]'
                                        : 'bg-white text-[#47505B] border-[#E3E6E2] hover:border-[#12352C]'
                                }`}
                            >
                                {cleanLabel}
                            </Link>
                        ) : (
                            <span
                                key={idx}
                                className="px-3 py-1.5 text-[12px] border border-[#E3E6E2] text-[#A1AAB5] bg-[#F7F8F6] rounded-[2px]"
                            >
                                {cleanLabel}
                            </span>
                        );
                    })}
                </div>
            )}

            {(modalState.type === 'create' || modalState.type === 'edit') && (
                <UserFormModal
                    mode={modalState.type}
                    targetUser={modalState.user}
                    roles={roles}
                    isSelf={modalState.user ? currentUser?.id === modalState.user.id : false}
                    isLastSuperAdmin={modalState.user ? isLastSuperAdmin(modalState.user) : false}
                    onClose={() => setModalState({ type: null, user: null })}
                />
            )}

            {modalState.type === 'password' && modalState.user && (
                <PasswordResetModal
                    targetUser={modalState.user}
                    onClose={() => setModalState({ type: null, user: null })}
                />
            )}
        </AdminLayout>
    );
}
