<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\OutboundLog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class QueueMonitorController extends Controller
{
    public function index(): Response
    {
        $pendingCount = Schema::hasTable('jobs') ? DB::table('jobs')->count() : 0;

        $failedJobs = [];
        if (Schema::hasTable('failed_jobs')) {
            $failedJobs = DB::table('failed_jobs')
                ->orderByDesc('id')
                ->limit(50)
                ->get(['id', 'uuid', 'queue', 'payload', 'exception', 'failed_at'])
                ->map(static function ($row): array {
                    $decoded = json_decode((string) $row->payload, true);
                    $jobName = is_array($decoded) ? (string) ($decoded['displayName'] ?? 'Unknown Job') : 'Unknown Job';
                    // Show only the first line of exception to keep logs clean & readable.
                    $firstLine = Str::limit(trim(Str::before((string) $row->exception, "\n")), 220, '…');

                    return [
                        'id' => $row->id,
                        'uuid' => $row->uuid,
                        'queue' => $row->queue,
                        'job_name' => $jobName,
                        'error' => $firstLine,
                        'failed_at' => $row->failed_at,
                    ];
                })
                ->values()
                ->all();
        }

        $outboundLogs = Schema::hasTable('outbound_logs')
            ? OutboundLog::query()->orderByDesc('id')->limit(60)->get()
            : collect();

        return Inertia::render('Admin/Jobs', [
            'pendingCount' => $pendingCount,
            'queueConnection' => (string) config('queue.default'),
            'failedJobs' => $failedJobs,
            'outboundLogs' => $outboundLogs,
        ])->withViewData([
            'seo' => ['title' => 'Jobs & Delivery Monitor | NDC Admin'],
        ]);
    }

    public function retry(Request $request, string $uuid): RedirectResponse
    {
        if (! preg_match('/^[A-Fa-f0-9-]{36}$/', $uuid)) {
            return back()->with('error', 'Invalid job identifier.');
        }

        $exit = Artisan::call('queue:retry', ['id' => [$uuid]]);
        AuditLog::record('queue.job_retried', null, ['uuid' => $uuid, 'ok' => $exit === 0], $request->ip());

        return $exit === 0
            ? back()->with('success', 'Failed job queued for retry.')
            : back()->with('error', 'Could not retry job.');
    }

    public function retryAll(Request $request): RedirectResponse
    {
        Artisan::call('queue:retry', ['id' => ['all']]);
        AuditLog::record('queue.jobs_retried_all', null, [], $request->ip());

        return back()->with('success', 'All failed jobs pushed back to the queue.');
    }

    public function forget(Request $request, string $uuid): RedirectResponse
    {
        if (! preg_match('/^[A-Fa-f0-9-]{36}$/', $uuid)) {
            return back()->with('error', 'Invalid job identifier.');
        }

        Artisan::call('queue:forget', ['id' => $uuid]);
        AuditLog::record('queue.job_deleted', null, ['uuid' => $uuid], $request->ip());

        return back()->with('success', 'Failed job record removed.');
    }
}
