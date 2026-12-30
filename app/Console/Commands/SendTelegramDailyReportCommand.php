<?php

namespace App\Console\Commands;

use App\Services\TelegramNotifier;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;

class SendTelegramDailyReportCommand extends Command
{
    protected $signature = 'telegram:daily-report
        {--hours=24 : Reporting lookback window in hours (1-168)}
        {--force : Send immediately even if digest is disabled, wrong hour, or already sent today}';

    protected $description = 'Send the website visitor and activity summary report to Telegram';

    public function handle(TelegramNotifier $notifier): int
    {
        $force = (bool) $this->option('force');
        $hours = max(1, min(168, (int) $this->option('hours')));
        $cfg = TelegramNotifier::config();

        if (! $force) {
            if (! $cfg['enabled'] || ! $cfg['notify_daily_digest'] || $cfg['bot_token'] === '' || $cfg['chat_id'] === '') {
                $this->line('Telegram daily digest is disabled or not configured.');

                return self::SUCCESS;
            }

            if (now()->utc()->hour !== (int) $cfg['daily_report_hour_utc']) {
                $this->line('Outside configured daily report UTC hour.');

                return self::SUCCESS;
            }

            $sentKey = 'ndc_tg_daily_sent:'.now()->utc()->toDateString();
            if (! Cache::add($sentKey, 1, now()->addHours(26))) {
                $this->line('Daily Telegram report already sent today.');

                return self::SUCCESS;
            }
        }

        $result = $notifier->sendDailyReport($hours);

        if (! $result['ok']) {
            if (! $force) {
                Cache::forget('ndc_tg_daily_sent:'.now()->utc()->toDateString());
            }
            $this->error((string) ($result['error'] ?? 'Failed to send Telegram report.'));

            return self::FAILURE;
        }

        $this->info('Telegram daily activity report sent.');

        return self::SUCCESS;
    }
}
