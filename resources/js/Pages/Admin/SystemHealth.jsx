import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2, Clock, Database, HardDrive, RefreshCw, Server, ShieldAlert, Zap } from 'lucide-react';
import AdminLayout from './AdminLayout';

const CHECK_META = {
    database: { label: 'Database', icon: Database },
    cache: { label: 'Cache Store', icon: Zap },
    storage: { label: 'Writable Storage', icon: HardDrive },
};

function StatusBadge({ ok, okLabel = 'Healthy', failLabel = 'Degraded' }) {
    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] border rounded-[2px] ${
                ok
                    ? 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]'
                    : 'bg-[#FDF4F3] text-[#7A231E] border-[#E5B8B4]'
            }`}
        >
            {ok ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
            {ok ? okLabel : failLabel}
        </span>
    );
}

export default function SystemHealth({ report = {} }) {
    const [refreshing, setRefreshing] = useState(false);

    const healthy = Boolean(report.healthy);
    const checks = report.checks || {};
    const queue = report.queue || {};
    const breakers = Object.values(report.circuit_breakers || {});
    const logErrors = report.recent_log_errors || {};
    const runtime = report.runtime || {};
    const warnings = Array.isArray(report.warnings) ? report.warnings : [];

    const refresh = () => {
        setRefreshing(true);
        router.reload({
            only: ['report'],
            preserveScroll: true,
            onFinish: () => setRefreshing(false),
        });
    };

    return (
        <AdminLayout
            title="System Health & Diagnostics"
            subtitle="Live readiness probes, queue backlog thresholds, circuit breakers, and sanitized runtime summary."
        >
            <Head title="System Health | NDC Admin" />

            {/* Overall Status Bar */}
            <div
                className={`border p-5 flex flex-wrap items-center justify-between gap-4 ${
                    healthy ? 'bg-[#EDF5F1] border-[#B7D4C6]' : 'bg-[#FDF4F3] border-[#E5B8B4]'
                }`}
            >
                <div className="flex items-center gap-3">
                    <div
                        className={`w-10 h-10 rounded-[2px] flex items-center justify-center ${
                            healthy ? 'bg-[#12352C] text-[#F7F8F6]' : 'bg-[#7A231E] text-[#F7F8F6]'
                        }`}
                    >
                        <Server className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="font-display text-2xl text-[#0E1116]">
                            {healthy ? 'All systems operational' : 'Attention required'}
                        </p>
                        <p className="text-[12.5px] text-[#47505B] flex flex-wrap items-center gap-2">
                            <Clock className="w-3.5 h-3.5" />
                            <span>
                                Checked: {report.timestamp ? new Date(report.timestamp).toLocaleString('en-GB') : '—'}
                            </span>
                            {report.request_id && (
                                <span className="font-mono text-[11.5px]">· Req: {report.request_id}</span>
                            )}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2.5">
                    <a
                        href="/admin/system-health"
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 bg-white border border-[#E3E6E2] text-[12.5px] font-semibold text-[#0E1116] hover:border-[#0E1116] rounded-[2px]"
                    >
                        Raw JSON
                    </a>
                    <button
                        type="button"
                        onClick={refresh}
                        disabled={refreshing}
                        className="ndc-press inline-flex items-center gap-1.5 px-4 py-2 bg-[#12352C] text-[#F7F8F6] text-[12.5px] font-semibold rounded-[2px] hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                        {refreshing ? 'Refreshing...' : 'Refresh Probes'}
                    </button>
                </div>
            </div>

            {warnings.length > 0 && (
                <div className="bg-[#FDF7EB] border border-[#E8D0A0] p-4 space-y-1.5">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#8F641D] flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4" />
                        Active Warnings
                    </p>
                    <ul className="list-disc pl-5 text-[13.5px] text-[#5C4112] space-y-0.5">
                        {warnings.map((w, idx) => (
                            <li key={idx}>{w}</li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Critical Dependency Checks */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Object.entries(checks).map(([key, check]) => {
                    const meta = CHECK_META[key] || { label: key, icon: Server };
                    const Icon = meta.icon;
                    const ok = check?.status === 'ok';
                    return (
                        <div key={key} className="bg-white border border-[#E3E6E2] p-5 space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#0E1116]">
                                    <Icon className="w-4 h-4 text-[#C6923A]" />
                                    {meta.label}
                                </span>
                                <StatusBadge ok={ok} okLabel="OK" failLabel="Error" />
                            </div>
                            <p className="font-display text-3xl text-[#0E1116]">
                                {check?.latency_ms ?? '—'} <span className="text-base text-[#5B6470] font-sans">ms</span>
                            </p>
                        </div>
                    );
                })}
            </div>

            {/* Queue & Logs + Circuit Breakers */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#E3E6E2] p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#ECEEEB] pb-3">
                        <h2 className="font-display text-xl text-[#0E1116]">Queue Health</h2>
                        <StatusBadge
                            ok={!queue.failed_threshold_exceeded && !queue.backlog_threshold_exceeded}
                            okLabel="Normal"
                            failLabel="Warning"
                        />
                    </div>
                    <dl className="grid grid-cols-2 gap-4 text-[13.5px]">
                        <div>
                            <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6470]">Connection</dt>
                            <dd className="font-mono text-[#0E1116] mt-0.5">{queue.connection || '—'}</dd>
                        </div>
                        <div>
                            <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6470]">Pending Jobs</dt>
                            <dd className="font-mono text-[#0E1116] mt-0.5">
                                {queue.pending_jobs ?? 'n/a'} (alert ≥ {queue.backlog_threshold ?? '—'})
                            </dd>
                        </div>
                        <div>
                            <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6470]">Failed Jobs</dt>
                            <dd className="font-mono text-[#0E1116] mt-0.5">
                                {queue.failed_jobs ?? 'n/a'} (alert ≥ {queue.failed_threshold ?? '—'})
                            </dd>
                        </div>
                        <div>
                            <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6470]">Log Tail ({logErrors.scanned_file || 'none'})</dt>
                            <dd className="font-mono text-[#0E1116] mt-0.5">
                                {logErrors.errors_in_tail ?? 0} err · {logErrors.warnings_in_tail ?? 0} warn
                            </dd>
                        </div>
                    </dl>
                </div>

                <div className="bg-white border border-[#E3E6E2] p-6 space-y-4">
                    <h2 className="font-display text-xl text-[#0E1116] border-b border-[#ECEEEB] pb-3">Circuit Breakers</h2>
                    {breakers.length === 0 ? (
                        <p className="text-[13.5px] text-[#5B6470]">No circuit breakers registered.</p>
                    ) : (
                        <div className="divide-y divide-[#ECEEEB]">
                            {breakers.map((cb) => (
                                <div key={cb.service} className="py-3 flex items-center justify-between gap-3">
                                    <div>
                                        <p className="font-mono text-[13px] font-semibold text-[#0E1116]">{cb.service}</p>
                                        <p className="text-[12px] text-[#5B6470]">
                                            Failures: {cb.failures}/{cb.threshold}
                                            {cb.retry_after_seconds > 0 ? ` · Retry in ${cb.retry_after_seconds}s` : ''}
                                        </p>
                                    </div>
                                    <StatusBadge
                                        ok={cb.state === 'closed'}
                                        okLabel="Closed"
                                        failLabel={String(cb.state || 'open').toUpperCase()}
                                    />
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Sanitized Runtime Configuration */}
            <div className="bg-white border border-[#E3E6E2] p-6 space-y-4">
                <h2 className="font-display text-xl text-[#0E1116] border-b border-[#ECEEEB] pb-3">
                    Runtime Environment (Sanitized)
                </h2>
                <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 text-[13px]">
                    {[
                        ['PHP Version', runtime.php_version],
                        ['Laravel Version', runtime.laravel_version],
                        ['Environment', runtime.environment],
                        ['Debug Mode', runtime.debug_mode ? 'ENABLED' : 'Off'],
                        ['Log Channel', runtime.log_channel],
                        ['Queue Connection', runtime.queue_connection],
                        ['Cache Store', runtime.cache_store],
                        ['Session Driver', runtime.session_driver],
                        ['Mail Mailer', runtime.mail_mailer],
                        ['SMTP Timeout', runtime.mail_timeout ? `${runtime.mail_timeout}s` : '—'],
                        ['Turnstile Bot Guard', runtime.turnstile_enabled ? 'Enabled' : 'Disabled'],
                    ].map(([label, value]) => (
                        <div key={label} className="bg-[#F7F8F6] border border-[#ECEEEB] p-3">
                            <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#5B6470]">{label}</dt>
                            <dd
                                className={`font-mono text-[13px] mt-0.5 ${
                                    label === 'Debug Mode' && value === 'ENABLED' && runtime.environment === 'production'
                                        ? 'text-[#7A231E] font-bold'
                                        : 'text-[#0E1116]'
                                }`}
                            >
                                {String(value ?? '—')}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>
        </AdminLayout>
    );
}
