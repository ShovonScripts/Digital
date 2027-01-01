import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Archive, Download, Play, Trash2 } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { useConfirm } from '../../Components/ConfirmDialog';

function formatBytes(bytes) {
    const n = Number(bytes || 0);
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export default function Backups({ backups = [], zipAvailable = true }) {
    const confirm = useConfirm();
    const [running, setRunning] = useState(false);

    const runNow = () => {
        setRunning(true);
        router.post('/admin/backups/run', {}, {
            preserveScroll: true,
            onFinish: () => setRunning(false),
        });
    };

    const remove = async (filename) => {
        if (!(await confirm({ title: 'Delete Backup Archive', message: `Delete backup archive ${filename}?`, confirmLabel: 'Delete' }))) return;
        router.delete(`/admin/backups/${encodeURIComponent(filename)}`, { preserveScroll: true });
    };

    return (
        <AdminLayout
            title="Database & Media Backups"
            subtitle="Automated daily portable backups (database SQL dump + uploaded media) stored privately outside public web root. Retains latest 14 archives."
        >
            <Head title="Backups | NDC Admin" />

            <div className="bg-white border border-[#E3E6E2] p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-0.5">
                    <p className="text-[14px] font-semibold text-[#0E1116]">
                        {backups.length} backup archive(s) stored privately
                    </p>
                    <p className="text-[12.5px] text-[#5B6470]">
                        Scheduled daily via <code className="bg-[#ECEEEB] px-1">ops:backup</code> at 03:45 UTC (cPanel cron: <code className="bg-[#ECEEEB] px-1">schedule:run</code>).
                    </p>
                </div>
                <button
                    type="button"
                    disabled={!zipAvailable || running}
                    onClick={runNow}
                    className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-white px-5 py-2.5 rounded-[2px] text-[13px] font-semibold disabled:opacity-50 cursor-pointer"
                >
                    <Play className="w-3.5 h-3.5 text-[#C6923A]" />
                    {running ? 'Creating Backup...' : 'Run Backup Now'}
                </button>
            </div>

            {!zipAvailable && (
                <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-3 text-[13.5px]">
                    PHP <code className="font-mono">ZipArchive</code> extension is not enabled on this server. Enable <code className="font-mono">ext-zip</code> in PHP/cPanel to create backups.
                </div>
            )}

            {backups.length === 0 ? (
                <div className="bg-white border border-[#E3E6E2] p-12 text-center space-y-2">
                    <Archive className="w-8 h-8 mx-auto text-[#8C96A3]" />
                    <p className="font-display text-2xl text-[#0E1116]">No backups created yet</p>
                    <p className="text-[13.5px] text-[#5B6470]">Click "Run Backup Now" above to create your first portable ZIP archive.</p>
                </div>
            ) : (
                <div className="bg-white border border-[#E3E6E2] overflow-x-auto">
                    <table className="w-full text-[13.5px]">
                        <thead>
                            <tr className="bg-[#F7F8F6] border-b border-[#E3E6E2] text-left text-[11px] uppercase tracking-[0.08em] text-[#5B6470]">
                                <th className="px-5 py-3">Archive File</th>
                                <th className="px-5 py-3">Created</th>
                                <th className="px-5 py-3 text-right">Size</th>
                                <th className="px-5 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECEEEB]">
                            {backups.map((b) => (
                                <tr key={b.filename}>
                                    <td className="px-5 py-3.5 font-mono text-[13px] text-[#0E1116]">{b.filename}</td>
                                    <td className="px-5 py-3.5 text-[#5B6470]">{new Date(b.created_at).toLocaleString('en-GB')}</td>
                                    <td className="px-5 py-3.5 text-right font-mono">{formatBytes(b.size_bytes)}</td>
                                    <td className="px-5 py-3.5">
                                        <div className="flex items-center justify-end gap-3">
                                            <a
                                                href={`/admin/backups/${encodeURIComponent(b.filename)}/download`}
                                                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#12352C] hover:underline"
                                            >
                                                <Download className="w-3.5 h-3.5" /> Download
                                            </a>
                                            <button
                                                type="button"
                                                onClick={() => remove(b.filename)}
                                                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#7A231E] hover:underline cursor-pointer"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" /> Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </AdminLayout>
    );
}
