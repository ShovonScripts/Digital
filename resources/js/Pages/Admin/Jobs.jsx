import React from 'react';
import { Head, router } from '@inertiajs/react';
import { CheckCircle2, Mail, RotateCcw, Send, Trash2, AlertTriangle } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { useConfirm } from '../../Components/ConfirmDialog';

export default function Jobs({ pendingCount = 0, queueConnection = 'database', failedJobs = [], outboundLogs = [] }) {
    const confirm = useConfirm();
    const retryOne = (uuid) => {
        router.post(`/admin/jobs/${uuid}/retry`, {}, { preserveScroll: true });
    };
    const retryAll = async () => {
        if (!(await confirm({ title: 'Retry Failed Jobs', message: 'Retry all failed jobs now?', confirmLabel: 'Retry All', tone: 'primary' }))) return;
        router.post('/admin/jobs/retry-all', {}, { preserveScroll: true });
    };
    const deleteOne = async (uuid) => {
        if (!(await confirm({ title: 'Delete Failed Job', message: 'Delete this failed job record permanently?', confirmLabel: 'Delete' }))) return;
        router.delete(`/admin/jobs/${uuid}`, { preserveScroll: true });
    };

    return (
        <AdminLayout
            title="Jobs & Outbound Delivery Monitor"
            subtitle="Inspect pending queue items, retry failed background jobs, and verify recent email and Telegram deliveries."
        >
            <Head title="Jobs & Delivery | NDC Admin" />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-[#E3E6E2] p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6470]">Queue Driver</p>
                    <p className="font-mono text-xl text-[#0E1116] mt-1">{queueConnection}</p>
                </div>
                <div className="bg-white border border-[#E3E6E2] p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6470]">Pending Jobs</p>
                    <p className="font-display text-3xl text-[#0E1116] mt-1">{pendingCount}</p>
                </div>
                <div className={`border p-5 ${failedJobs.length > 0 ? 'bg-[#FDF4F3] border-[#E5B8B4]' : 'bg-[#EDF5F1] border-[#B7D4C6]'}`}>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6470]">Failed Jobs</p>
                    <p className={`font-display text-3xl mt-1 ${failedJobs.length > 0 ? 'text-[#7A231E]' : 'text-[#12352C]'}`}>
                        {failedJobs.length}
                    </p>
                </div>
            </div>

            {/* Failed Jobs */}
            <section className="bg-white border border-[#E3E6E2] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E3E6E2] flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-xl text-[#0E1116]">Failed Queue Jobs</h2>
                    {failedJobs.length > 0 && (
                        <button
                            type="button"
                            onClick={retryAll}
                            className="inline-flex items-center gap-1.5 bg-[#12352C] text-white px-4 py-2 text-[12.5px] font-semibold rounded-[2px] cursor-pointer"
                        >
                            <RotateCcw className="w-3.5 h-3.5" /> Retry All
                        </button>
                    )}
                </div>

                {failedJobs.length === 0 ? (
                    <div className="p-8 text-center text-[13.5px] text-[#5B6470] flex items-center justify-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#12352C]" />
                        <span>Zero failed jobs in the queue.</span>
                    </div>
                ) : (
                    <div className="divide-y divide-[#ECEEEB]">
                        {failedJobs.map((job) => (
                            <div key={job.uuid} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div className="space-y-1 min-w-0">
                                    <p className="font-mono text-[13px] font-semibold text-[#0E1116] flex items-center gap-2">
                                        <AlertTriangle className="w-4 h-4 text-[#7A231E] shrink-0" />
                                        <span className="truncate">{job.job_name}</span>
                                    </p>
                                    <p className="text-[12px] text-[#7A231E] break-all">{job.error}</p>
                                    <p className="text-[11.5px] text-[#5B6470]">
                                        Queue: <span className="font-mono">{job.queue}</span> · Failed: {job.failed_at}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => retryOne(job.uuid)}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#12352C] text-white text-[12px] font-semibold rounded-[2px] cursor-pointer"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" /> Retry
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => deleteOne(job.uuid)}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#E5B8B4] text-[#7A231E] text-[12px] font-semibold rounded-[2px] cursor-pointer"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" /> Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Outbound Mail & Telegram Logs */}
            <section className="bg-white border border-[#E3E6E2] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E3E6E2]">
                    <h2 className="font-display text-xl text-[#0E1116]">Recent Outbound Deliveries (Mail &amp; Telegram)</h2>
                    <p className="text-[12px] text-[#5B6470]">Recipients are masked automatically for privacy. Latest 60 events.</p>
                </div>

                {outboundLogs.length === 0 ? (
                    <div className="p-8 text-center text-[13.5px] text-[#5B6470]">No outbound emails or Telegram alerts logged yet.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-[13px]">
                            <thead>
                                <tr className="bg-[#F7F8F6] border-b border-[#E3E6E2] text-left text-[11px] uppercase tracking-[0.08em] text-[#5B6470]">
                                    <th className="px-5 py-2.5">Channel</th>
                                    <th className="px-5 py-2.5">Recipient</th>
                                    <th className="px-5 py-2.5">Subject / Event</th>
                                    <th className="px-5 py-2.5">Status</th>
                                    <th className="px-5 py-2.5">Sent At</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#ECEEEB]">
                                {outboundLogs.map((log) => (
                                    <tr key={log.id}>
                                        <td className="px-5 py-3 capitalize font-medium">
                                            <span className="inline-flex items-center gap-1.5">
                                                {log.channel === 'telegram' ? (
                                                    <Send className="w-3.5 h-3.5 text-[#12352C]" />
                                                ) : (
                                                    <Mail className="w-3.5 h-3.5 text-[#C6923A]" />
                                                )}
                                                {log.channel}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 font-mono text-[12px] text-[#47505B]">{log.recipient}</td>
                                        <td className="px-5 py-3 text-[#0E1116]">
                                            <p className="truncate max-w-sm">{log.subject}</p>
                                            {log.error_message && <p className="text-[11px] text-[#7A231E]">{log.error_message}</p>}
                                        </td>
                                        <td className="px-5 py-3">
                                            <span
                                                className={`px-2 py-0.5 text-[10.5px] font-semibold uppercase rounded-[2px] border ${
                                                    log.status === 'sent'
                                                        ? 'bg-[#EDF5F1] text-[#12352C] border-[#B7D4C6]'
                                                        : 'bg-[#FDF4F3] text-[#7A231E] border-[#E5B8B4]'
                                                }`}
                                            >
                                                {log.status}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 text-[#5B6470] whitespace-nowrap">
                                            {log.created_at ? new Date(log.created_at).toLocaleString('en-GB') : '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </AdminLayout>
    );
}
