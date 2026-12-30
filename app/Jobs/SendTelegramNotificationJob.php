<?php

namespace App\Jobs;

use App\Services\TelegramNotifier;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class SendTelegramNotificationJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public int $timeout = 15;

    public function __construct(public readonly string $htmlMessage)
    {
        $this->onQueue('default');
        $this->afterCommit();
    }

    /**
     * @return list<int>
     */
    public function backoff(): array
    {
        return [15, 60, 180];
    }

    public function handle(TelegramNotifier $notifier): void
    {
        $result = $notifier->sendMessage($this->htmlMessage);

        if (! $result['ok'] && str_contains((string) $result['error'], 'temporarily paused')) {
            $this->release(60);
        }
    }

    public function failed(\Throwable $e): void
    {
        Log::warning('telegram.job_failed', [
            'exception' => $e::class,
        ]);
    }
}
