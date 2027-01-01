import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import { Loader2, Search, UserPlus, Edit3, KeyRound, Power, ShieldCheck } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { useConfirm } from '../../Components/ConfirmDialog';
import AdminPagination from '../../Components/Admin/AdminPagination';
import OptimisticNotice from '../../Components/OptimisticNotice';
import { ModalSkeleton, TableRowsSkeleton } from '../../Components/Skeletons';
import { ModalErrorBoundary } from '../../Components/AppErrorBoundary';
import { ErrorBanner } from '../../Components/AsyncState';
import { useOptimisticList } from '../../hooks/useOptimisticList';
import { useDebouncedSearch } from '../../hooks/useDebouncedSearch';
import { optimisticRequest } from '../../lib/optimisticRequest';

const UserFormModal = lazy(() => import('../../Components/Admin/UserFormModal'));
const PasswordResetModal = lazy(() => import('../../Components/Admin/PasswordResetModal'));

const ROLE_BADGES = {
    super_admin: 'bg-[#12352C] text-[#F7F8F6] border-[#12352C]',
    consultant: 'bg-[#EEF3FB] text-[#1D4E89] border-[#C7D9F2]',
    project_manager: 'bg-[#FDF7EB] text-[#8F641D] border-[#E8D0A0]',
    finance: 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]',
    editor: 'bg-[#F7F8F6] text-[#47505B] border-[#D3D7D2]',
};

export default function Users({
    users = { data: [], links: [], total: 0 },
    roles = {},
    stats = {},
    filters = {},
}) {
    const confirm = useConfirm();
    const { props } = usePage();
    const currentUser = props.auth?.user;
    const pageErrors = props.errors || {};

    const [roleFilter, setRoleFilter] = useState(filters.role || 'all');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [modalState, setModalState] = useState({ type: null, user: null });
    const [localStats, setLocalStats] = useState(stats);
    const [notice, setNotice] = useState(null);

    const { search, setSearch, isSearching, searchError, retrySearch, clearSearchError, triggerSearch, triggerFilter } = useDebouncedSearch({
        endpoint: '/admin/users',
        initialSearch: filters.search || '',
        only: ['users', 'stats', 'filters'],
        defaults: { role: 'all', status: 'all' },
        delay: 350,
        getParams: (normalizedSearch, overrides = {}) => ({
            search: normalizedSearch,
            role: overrides.role !== undefined ? overrides.role : roleFilter,
            status: overrides.status !== undefined ? overrides.status : statusFilter,
        }),
    });

    const { items: rows, patchItem } = useOptimisticList(users.data || []);
    const links = users.links || [];

    useEffect(() => {
        setLocalStats(stats);
    }, [stats]);

    useEffect(() => {
        setRoleFilter(filters.role || 'all');
        setStatusFilter(filters.status || 'all');
    }, [filters.role, filters.status]);

    const applyFilters = (nextRole, nextStatus) => {
        triggerFilter({ role: nextRole, status: nextStatus });
    };

    const handleToggleStatus = async (member) => {
        const nextActive = !member.is_active;
        const actionLabel = member.is_active ? 'deactivate' : 'activate';
        const note = member.is_active
            ? ' Their active sessions will be revoked immediately.'
            : ' They will regain Command Desk access according to their assigned role.';
        if (
            !(await confirm({
                title: `${member.is_active ? 'Deactivate' : 'Activate'} Team Member`,
                message: `Are you sure you want to ${actionLabel} ${member.name} (${member.email})?${note}`,
                confirmLabel: member.is_active ? 'Deactivate' : 'Activate',
                tone: member.is_active ? 'danger' : 'primary',
            }))
        ) {
            return;
        }

        setNotice(null);
        const delta = nextActive ? 1 : -1;
        const superDelta = member.role === 'super_admin' ? delta : 0;

        setLocalStats((prev) => ({
            ...prev,
            active: Math.max(0, (prev.active ?? 0) + delta),
            inactive: Math.max(0, (prev.inactive ?? 0) - delta),
            active_super_admins: Math.max(0, (prev.active_super_admins ?? 0) + superDelta),
        }));

        patchItem(
            member.id,
            { is_active: nextActive },
            async (optimistic) => {
                const res = await optimisticRequest(`/admin/users/${member.id}/status`, { method: 'PATCH' });
                return {
                    ...res,
                    item: { ...optimistic, is_active: Boolean(res.user?.is_active ?? optimistic.is_active) },
                };
            },
            {
                onSuccess: (res) => setNotice({ type: 'success', message: res.message || `Updated ${member.email}.` }),
                onError: (err) => {
                    setLocalStats((prev) => ({
                        ...prev,
                        active: Math.max(0, (prev.active ?? 0) - delta),
                        inactive: Math.max(0, (prev.inactive ?? 0) + delta),
                        active_super_admins: Math.max(0, (prev.active_super_admins ?? 0) - superDelta),
                    }));
                    setNotice({ type: 'error', message: err.message });
                },
            }
        );
    };

    const isLastSuperAdmin = (member) =>
        member.role === 'super_admin' && member.is_active && (localStats.active_super_admins ?? 0) <= 1;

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
                    <p className="font-display text-3xl text-[#0E1116]">{localStats.total ?? 0}</p>
                </div>
                <div className="bg-white border border-[#E3E6E2] p-5 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#47505B]">Active Staff</p>
                    <p className="font-display text-3xl text-[#12352C]">{localStats.active ?? 0}</p>
                </div>
                <div className="bg-white border border-[#E3E6E2] p-5 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#47505B]">Active Super Admins</p>
                    <p className="font-display text-3xl text-[#0E1116]">{localStats.active_super_admins ?? 0}</p>
                </div>
                <div className="bg-white border border-[#E3E6E2] p-5 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#47505B]">Deactivated</p>
                    <p className="font-display text-3xl text-[#7A231E]">{localStats.inactive ?? 0}</p>
                </div>
            </div>

            <OptimisticNotice notice={notice} onDismiss={() => setNotice(null)} />
            <ErrorBanner message={searchError} onRetry={retrySearch} onDismiss={clearSearchError} />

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
                            triggerSearch();
                        }}
                        className="relative w-full sm:w-56"
                    >
                        {isSearching ? (
                            <Loader2 className="w-4 h-4 text-[#12352C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none animate-spin" />
                        ) : (
                            <Search className="w-4 h-4 text-[#47505B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        )}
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
                            applyFilters(e.target.value, statusFilter);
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
                            applyFilters(roleFilter, e.target.value);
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
                {!isSearching && rows.length === 0 ? (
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
                                {isSearching ? (
                                    <TableRowsSkeleton rows={Math.min(6, Math.max(3, rows.length || 4))} columns={5} />
                                ) : rows.map((member) => {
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

            <AdminPagination links={links} />

            {(modalState.type === 'create' || modalState.type === 'edit') && (
                <ModalErrorBoundary onClose={() => setModalState({ type: null, user: null })}>
                    <Suspense fallback={<ModalSkeleton variant="form" label="Loading team account dialog..." />}>
                        <UserFormModal
                            mode={modalState.type}
                            targetUser={modalState.user}
                            roles={roles}
                            isSelf={modalState.user ? currentUser?.id === modalState.user.id : false}
                            isLastSuperAdmin={modalState.user ? isLastSuperAdmin(modalState.user) : false}
                            onClose={() => setModalState({ type: null, user: null })}
                        />
                    </Suspense>
                </ModalErrorBoundary>
            )}

            {modalState.type === 'password' && modalState.user && (
                <ModalErrorBoundary onClose={() => setModalState({ type: null, user: null })}>
                    <Suspense fallback={<ModalSkeleton variant="compact" label="Loading password dialog..." />}>
                        <PasswordResetModal
                            targetUser={modalState.user}
                            onClose={() => setModalState({ type: null, user: null })}
                        />
                    </Suspense>
                </ModalErrorBoundary>
            )}
        </AdminLayout>
    );
}
