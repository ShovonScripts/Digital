<?php

namespace App\Console\Commands;

use App\Models\AuditLog;
use App\Models\OutboundLog;
use App\Models\PageView;
use App\Models\Proposal;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class MaintainPlatformCommand extends Command
{
    protected $signature = 'ops:maintain
        {--analytics-days=180 : Retain first-party page_views for this many days}
        {--audit-days=365 : Retain audit_logs for this many days}
        {--outbound-days=90 : Retain outbound_logs for this many days}
        {--failed-job-days=90 : Retain failed_jobs for this many days}';

    protected $description = 'Prune stale telemetry/audit logs and mark overdue sent proposals as expired';

    public function handle(): int
    {
        $analyticsDays = max(30, (int) $this->option('analytics-days'));
        $auditDays = max(90, (int) $this->option('audit-days'));
        $outboundDays = max(14, (int) $this->option('outbound-days'));
        $failedJobDays = max(14, (int) $this->option('failed-job-days'));

        $prunedViews = 0;
        if (Schema::hasTable('page_views')) {
            $prunedViews = PageView::query()
                ->where('created_at', '<', now()->subDays($analyticsDays))
                ->delete();
        }

        $prunedLogs = 0;
        if (Schema::hasTable('audit_logs')) {
            $prunedLogs = AuditLog::query()
                ->where('created_at', '<', now()->subDays($auditDays))
                ->delete();
        }

        $prunedOutbound = 0;
        if (Schema::hasTable('outbound_logs')) {
            $prunedOutbound = OutboundLog::query()
                ->where('created_at', '<', now()->subDays($outboundDays))
                ->delete();
        }

        $prunedFailedJobs = 0;
        $failedTable = (string) config('queue.failed.table', 'failed_jobs');
        if (Schema::hasTable($failedTable)) {
            $prunedFailedJobs = DB::table($failedTable)
                ->where('failed_at', '<', now()->subDays($failedJobDays))
                ->delete();
        }

        $expiredProposals = 0;
        if (Schema::hasTable('proposals')) {
            $expiredProposals = Proposal::query()
                ->whereIn('status', [Proposal::STATUS_SENT, Proposal::STATUS_VIEWED])
                ->whereNotNull('valid_until')
                ->where('valid_until', '<', now()->startOfDay())
                ->update(['status' => Proposal::STATUS_EXPIRED, 'updated_at' => now()]);
        }

        $this->info("Maintenance complete: pruned page_views={$prunedViews}, audit_logs={$prunedLogs}, outbound_logs={$prunedOutbound}, failed_jobs={$prunedFailedJobs}; expired_proposals={$expiredProposals}.");

        return self::SUCCESS;
    }
}
