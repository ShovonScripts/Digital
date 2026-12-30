<?php

namespace App\Console\Commands;

use App\Services\SystemHealthService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class MonitorHealthCommand extends Command
{
    protected $signature = 'ops:health
        {--json : Emit structured JSON output for cron or monitoring ingestion}
        {--alert : Write a structured warning/error log entry when degraded}';

    protected $description = 'Check database, cache, storage, queue backlog, failed jobs, and circuit breakers';

    public function handle(SystemHealthService $health): int
    {
        $report = $health->diagnostics();
        $isHealthy = (bool) $report['healthy'];

        if ($this->option('alert') && ! $isHealthy) {
            Log::error('ops.health_degraded', [
                'status' => $report['status'],
                'checks' => $report['checks'],
                'queue' => $report['queue'],
                'circuit_breakers' => $report['circuit_breakers'],
                'warnings' => $report['warnings'],
            ]);
        }

        if ($this->option('json')) {
            $this->line((string) json_encode($report, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT));

            return $isHealthy ? self::SUCCESS : self::FAILURE;
        }

        $this->info('NDC System Health: '.($isHealthy ? 'HEALTHY' : 'DEGRADED'));
        $rows = [];
        foreach ($report['checks'] as $name => $result) {
            $rows[] = [$name, strtoupper($result['status']), $result['latency_ms'].' ms'];
        }
        $rows[] = [
            'queue ('.$report['queue']['connection'].')',
            $report['queue']['failed_threshold_exceeded'] || $report['queue']['backlog_threshold_exceeded'] ? 'WARNING' : 'OK',
            'pending='.($report['queue']['pending_jobs'] ?? 'n/a').', failed='.($report['queue']['failed_jobs'] ?? 'n/a'),
        ];
        foreach ($report['circuit_breakers'] as $cb) {
            $rows[] = ["cb:{$cb['service']}", strtoupper($cb['state']), "failures={$cb['failures']}/{$cb['threshold']}"];
        }

        $this->table(['Component', 'Status', 'Detail'], $rows);

        foreach ($report['warnings'] as $warning) {
            $this->warn(" - {$warning}");
        }

        return $isHealthy ? self::SUCCESS : self::FAILURE;
    }
}
