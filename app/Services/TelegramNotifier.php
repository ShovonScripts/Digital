<?php

namespace App\Services;

use App\Jobs\SendTelegramNotificationJob;
use App\Models\ConsultationRequest;
use App\Models\OutboundLog;
use App\Models\PageView;
use App\Models\Proposal;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class TelegramNotifier
{
    public const CACHE_KEY = 'ndc_private_telegram_config';

    public const GROUP = 'telegram';

    private const HIGH_INTENT_TYPES = ['case_study', 'post', 'audit', 'capabilities', 'process', 'about'];

    private const DEFAULT_CONFIG = [
        'enabled' => false,
        'bot_token' => '',
        'chat_id' => '',
        'notify_new_visitor' => true,
        'notify_page_activity' => true,
        'notify_leads' => true,
        'notify_admin_logins' => true,
        'notify_daily_digest' => true,
        'include_ip' => false,
        'visit_cooldown_minutes' => 30,
        'activity_cooldown_minutes' => 3,
        'daily_report_hour_utc' => 9,
    ];

    /**
     * Never share bot_token outside backend PHP. Keys live under group='telegram'
     * and are intentionally excluded from SiteSetting::defaults() so Inertia never leaks them.
     *
     * @return array<string, mixed>
     */
    public static function config(): array
    {
        try {
            $raw = Cache::remember(self::CACHE_KEY, 300, static function (): array {
                if (! Schema::hasTable('site_settings')) {
                    return [];
                }

                return SiteSetting::query()
                    ->where('group', self::GROUP)
                    ->pluck('value', 'key')
                    ->toArray();
            });
        } catch (\Throwable) {
            $raw = [];
        }

        $dbToken = '';
        if (! empty($raw['telegram_bot_token'])) {
            try {
                $dbToken = trim(Crypt::decryptString((string) $raw['telegram_bot_token']));
            } catch (\Throwable) {
                $dbToken = '';
            }
        }

        $envToken = trim((string) config('services.telegram.bot_token', ''));
        $token = $dbToken !== '' ? $dbToken : $envToken;
        $tokenSource = $dbToken !== '' ? 'admin' : ($envToken !== '' ? 'env' : 'none');

        $dbChatId = trim((string) ($raw['telegram_chat_id'] ?? ''));
        $envChatId = trim((string) config('services.telegram.chat_id', ''));
        $chatId = $dbChatId !== '' ? $dbChatId : $envChatId;

        $bool = static function (string $key, bool $default) use ($raw): bool {
            if (! array_key_exists($key, $raw) || $raw[$key] === null || $raw[$key] === '') {
                return $default;
            }

            return (string) $raw[$key] === '1';
        };

        $intClamp = static function (string $key, int $default, int $min, int $max) use ($raw): int {
            if (! array_key_exists($key, $raw) || $raw[$key] === null || $raw[$key] === '') {
                return $default;
            }

            return max($min, min($max, (int) $raw[$key]));
        };

        return [
            'enabled' => $bool('telegram_enabled', self::DEFAULT_CONFIG['enabled']),
            'bot_token' => $token,
            'token_source' => $tokenSource,
            'chat_id' => $chatId,
            'notify_new_visitor' => $bool('telegram_notify_new_visitor', self::DEFAULT_CONFIG['notify_new_visitor']),
            'notify_page_activity' => $bool('telegram_notify_page_activity', self::DEFAULT_CONFIG['notify_page_activity']),
            'notify_leads' => $bool('telegram_notify_leads', self::DEFAULT_CONFIG['notify_leads']),
            'notify_admin_logins' => $bool('telegram_notify_admin_logins', self::DEFAULT_CONFIG['notify_admin_logins']),
            'notify_daily_digest' => $bool('telegram_notify_daily_digest', self::DEFAULT_CONFIG['notify_daily_digest']),
            'include_ip' => $bool('telegram_include_ip', self::DEFAULT_CONFIG['include_ip']),
            'visit_cooldown_minutes' => $intClamp('telegram_visit_cooldown_minutes', 30, 5, 1440),
            'activity_cooldown_minutes' => $intClamp('telegram_activity_cooldown_minutes', 3, 1, 120),
            'daily_report_hour_utc' => $intClamp('telegram_daily_report_hour_utc', 9, 0, 23),
        ];
    }

    /**
     * Token-safe representation passed to the Super Admin Settings UI.
     *
     * @return array<string, mixed>
     */
    public static function publicConfig(): array
    {
        $cfg = self::config();
        $token = (string) $cfg['bot_token'];

        return [
            'enabled' => (bool) $cfg['enabled'],
            'has_token' => $token !== '',
            'token_source' => $cfg['token_source'],
            'token_hint' => $token !== '' ? '...'.substr($token, -4) : null,
            'chat_id' => (string) $cfg['chat_id'],
            'notify_new_visitor' => (bool) $cfg['notify_new_visitor'],
            'notify_page_activity' => (bool) $cfg['notify_page_activity'],
            'notify_leads' => (bool) $cfg['notify_leads'],
            'notify_admin_logins' => (bool) $cfg['notify_admin_logins'],
            'notify_daily_digest' => (bool) $cfg['notify_daily_digest'],
            'include_ip' => (bool) $cfg['include_ip'],
            'visit_cooldown_minutes' => (int) $cfg['visit_cooldown_minutes'],
            'activity_cooldown_minutes' => (int) $cfg['activity_cooldown_minutes'],
            'daily_report_hour_utc' => (int) $cfg['daily_report_hour_utc'],
        ];
    }

    public static function clearCache(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    public static function isReady(): bool
    {
        $cfg = self::config();

        return $cfg['enabled'] && $cfg['bot_token'] !== '' && $cfg['chat_id'] !== '';
    }

    public function notifyPageVisit(
        Request $request,
        string $path,
        string $resourceType,
        ?string $resourceSlug,
        string $leadSource,
        ?string $referrerHost,
        string $visitorHash
    ): void {
        try {
            $cfg = self::config();
            if (! $cfg['enabled'] || $cfg['bot_token'] === '' || $cfg['chat_id'] === '') {
                return;
            }

            $client = $this->detectClientSummary((string) $request->userAgent());
            $timeLabel = now()->utc()->format('d M Y, H:i').' UTC';
            $ipLine = $cfg['include_ip'] && $request->ip()
                ? "\n<b>IP:</b> <code>".$this->escape((string) $request->ip()).'</code>'
                : '';

            $visitKey = "ndc_tg_visit:{$visitorHash}";
            $isFirstVisitInWindow = Cache::add(
                $visitKey,
                1,
                now()->addMinutes((int) $cfg['visit_cooldown_minutes'])
            );

            if ($isFirstVisitInWindow && $cfg['notify_new_visitor']) {
                $refText = $referrerHost ? ' (via '.$this->escape($referrerHost).')' : '';
                $html = "<b>🌐 New Website Visitor</b>\n"
                    .'<b>Page:</b> <code>'.$this->escape($path)."</code>\n"
                    .'<b>Source:</b> '.$this->escape($leadSource).$refText."\n"
                    .'<b>Device:</b> '.$this->escape($client)."\n"
                    .'<b>Time:</b> '.$this->escape($timeLabel)
                    .$ipLine;

                SendTelegramNotificationJob::dispatch($html);

                return;
            }

            if (! $cfg['notify_page_activity'] || ! in_array($resourceType, self::HIGH_INTENT_TYPES, true)) {
                return;
            }

            $activityKey = "ndc_tg_act:{$visitorHash}:{$resourceType}:".md5($path);
            $canAlertActivity = Cache::add(
                $activityKey,
                1,
                now()->addMinutes((int) $cfg['activity_cooldown_minutes'])
            );

            if (! $canAlertActivity) {
                return;
            }

            $label = $this->describeActivity($resourceType, $resourceSlug, $path);
            $html = "<b>👀 Visitor Activity</b>\n"
                .'<b>Action:</b> '.$this->escape($label)."\n"
                .'<b>Path:</b> <code>'.$this->escape($path)."</code>\n"
                .'<b>Source:</b> '.$this->escape($leadSource)."\n"
                .'<b>Device:</b> '.$this->escape($client)."\n"
                .'<b>Time:</b> '.$this->escape($timeLabel)
                .$ipLine;

            SendTelegramNotificationJob::dispatch($html);
        } catch (\Throwable $e) {
            Log::warning('telegram.notify_visit_failed', ['exception' => $e::class]);
        }
    }

    public function notifyNewLead(ConsultationRequest $lead): void
    {
        try {
            $cfg = self::config();
            if (! $cfg['enabled'] || ! $cfg['notify_leads'] || $cfg['bot_token'] === '' || $cfg['chat_id'] === '') {
                return;
            }

            $disciplines = is_array($lead->selected_disciplines)
                ? implode(', ', array_slice($lead->selected_disciplines, 0, 5))
                : '';

            $briefExcerpt = Str::limit(preg_replace('/\s+/', ' ', (string) $lead->brief) ?? '', 260, '…');
            $crmUrl = url('/admin/leads');

            $lines = [
                '<b>🚨 New Strategy Audit Lead</b>',
                '<b>Ref:</b> <code>'.$this->escape((string) $lead->reference_code).'</code>',
                '<b>Company:</b> '.$this->escape((string) $lead->company_name),
                '<b>Contact:</b> '.$this->escape((string) $lead->full_name),
                '<b>Email:</b> '.$this->escape((string) $lead->email),
            ];

            if (! empty($lead->whatsapp_phone)) {
                $lines[] = '<b>Phone:</b> '.$this->escape((string) $lead->whatsapp_phone);
            }
            if ($disciplines !== '') {
                $lines[] = '<b>Services:</b> '.$this->escape($disciplines);
            }
            $lines[] = '<b>Budget:</b> '.$this->escape((string) $lead->budget_tier);
            $lines[] = '<b>Timeline:</b> '.$this->escape((string) $lead->timeline);
            $lines[] = '<b>Channel:</b> '.$this->escape(ucfirst((string) $lead->preferred_channel));
            $lines[] = '<b>Source:</b> '.$this->escape((string) ($lead->lead_source ?: 'Direct'));
            if ($briefExcerpt !== '') {
                $lines[] = "\n<b>Brief:</b> ".$this->escape($briefExcerpt);
            }
            $lines[] = "\n<a href=\"".$this->escape($crmUrl).'">Open Admin Leads CRM</a>';

            SendTelegramNotificationJob::dispatch(implode("\n", $lines));
        } catch (\Throwable $e) {
            Log::warning('telegram.notify_lead_failed', ['exception' => $e::class]);
        }
    }

    public function notifyAdminLogin(User $user, ?string $ip, string $userAgent): void
    {
        try {
            $cfg = self::config();
            if (! $cfg['enabled'] || ! $cfg['notify_admin_logins'] || $cfg['bot_token'] === '' || $cfg['chat_id'] === '') {
                return;
            }

            $client = $this->detectClientSummary($userAgent);
            $lines = [
                '<b>🔐 Admin Panel Sign-In</b>',
                '<b>User:</b> '.$this->escape((string) $user->name).' ('.$this->escape((string) $user->email).')',
                '<b>Role:</b> '.$this->escape(str_replace('_', ' ', (string) $user->role)),
                '<b>Device:</b> '.$this->escape($client),
                '<b>Time:</b> '.$this->escape(now()->utc()->format('d M Y, H:i').' UTC'),
            ];

            if ($cfg['include_ip'] && $ip) {
                $lines[] = '<b>IP:</b> <code>'.$this->escape($ip).'</code>';
            }

            SendTelegramNotificationJob::dispatch(implode("\n", $lines));
        } catch (\Throwable $e) {
            Log::warning('telegram.notify_login_failed', ['exception' => $e::class]);
        }
    }

    public function notifyProposalEvent(Proposal $proposal, string $event, ?string $note = null): void
    {
        try {
            $cfg = self::config();
            if (! $cfg['enabled'] || ! $cfg['notify_leads'] || $cfg['bot_token'] === '' || $cfg['chat_id'] === '') {
                return;
            }

            $headline = match ($event) {
                'viewed' => '👁 Proposal Viewed by Client',
                'accepted' => '✅ Proposal Accepted!',
                'revision_requested' => '📝 Proposal Revision Requested',
                default => '📄 Proposal Update',
            };

            $lines = [
                '<b>'.$headline.'</b>',
                '<b>Ref:</b> <code>'.$this->escape((string) $proposal->proposal_number).'</code> (v'.((int) $proposal->version).')',
                '<b>Title:</b> '.$this->escape((string) $proposal->title),
            ];
            if ($proposal->relationLoaded('client') && $proposal->client) {
                $lines[] = '<b>Client:</b> '.$this->escape((string) $proposal->client->company_name);
            }
            if ($note !== null && trim($note) !== '') {
                $lines[] = '<b>Note:</b> '.$this->escape(Str::limit(trim($note), 240, '…'));
            }
            $lines[] = '<a href="'.$this->escape(url("/admin/proposals/{$proposal->id}")).'">Open Proposal</a>';

            SendTelegramNotificationJob::dispatch(implode("\n", $lines));
        } catch (\Throwable $e) {
            Log::warning('telegram.notify_proposal_failed', ['exception' => $e::class]);
        }
    }

    public function notifyNewsletterConfirmed(string $email): void
    {
        try {
            $cfg = self::config();
            if (! $cfg['enabled'] || ! $cfg['notify_leads'] || $cfg['bot_token'] === '' || $cfg['chat_id'] === '') {
                return;
            }

            $html = "<b>📬 New Newsletter Subscriber</b>\n"
                .'<b>Email:</b> '.$this->escape($email)."\n"
                .'<b>Time:</b> '.$this->escape(now()->utc()->format('d M Y, H:i').' UTC');

            SendTelegramNotificationJob::dispatch($html);
        } catch (\Throwable $e) {
            Log::warning('telegram.notify_newsletter_failed', ['exception' => $e::class]);
        }
    }

    /**
     * @return array{ok: bool, error: ?string}
     */
    public function sendTestMessage(): array
    {
        $cfg = self::config();
        if ($cfg['bot_token'] === '' || $cfg['chat_id'] === '') {
            return ['ok' => false, 'error' => 'Please save a valid BotFather Bot Token and Chat ID first.'];
        }

        $siteName = (string) (SiteSetting::getAllCached()['short_name'] ?? config('app.name', 'NDC'));
        $html = "<b>✅ Telegram Reporting Connected</b>\n"
            .'Your website <b>'.$this->escape($siteName)."</b> is now connected to this Telegram chat.\n"
            .'<b>Site URL:</b> '.$this->escape(url('/'))."\n"
            .'<b>Time:</b> '.$this->escape(now()->utc()->format('d M Y, H:i').' UTC');

        return $this->sendMessage($html, $cfg['bot_token'], $cfg['chat_id']);
    }

    /**
     * Build and send a concise website activity summary for the past $hours hours.
     *
     * @return array{ok: bool, error: ?string}
     */
    public function sendDailyReport(int $hours = 24): array
    {
        $cfg = self::config();
        if ($cfg['bot_token'] === '' || $cfg['chat_id'] === '') {
            return ['ok' => false, 'error' => 'Telegram Bot Token or Chat ID is not configured.'];
        }

        $hours = max(1, min(168, $hours));
        $since = now()->subHours($hours);

        $viewStats = PageView::query()
            ->where('created_at', '>=', $since)
            ->selectRaw("COUNT(*) as total_views, COUNT(DISTINCT visitor_hash) as unique_visitors, SUM(CASE WHEN resource_type = 'audit' THEN 1 ELSE 0 END) as audit_views")
            ->first();

        $totalViews = (int) ($viewStats->total_views ?? 0);
        $uniqueVisitors = (int) ($viewStats->unique_visitors ?? 0);
        $auditViews = (int) ($viewStats->audit_views ?? 0);

        $newLeads = ConsultationRequest::query()
            ->where('created_at', '>=', $since)
            ->count();

        $topPages = PageView::query()
            ->where('created_at', '>=', $since)
            ->select('path', DB::raw('COUNT(*) as views'))
            ->groupBy('path')
            ->orderByDesc('views')
            ->limit(5)
            ->get();

        $topSources = PageView::query()
            ->where('created_at', '>=', $since)
            ->select('lead_source', DB::raw('COUNT(*) as views'))
            ->groupBy('lead_source')
            ->orderByDesc('views')
            ->limit(5)
            ->get();

        $siteName = (string) (SiteSetting::getAllCached()['short_name'] ?? 'NDC');
        $lines = [
            '<b>📊 '.$this->escape($siteName)." — Activity Report ({$hours}h)</b>",
            '<b>Page Views:</b> '.$totalViews,
            '<b>Unique Visitors:</b> '.$uniqueVisitors,
            '<b>Audit Page Visits:</b> '.$auditViews,
            '<b>New Strategy Leads:</b> '.$newLeads,
        ];

        if ($topPages->isNotEmpty()) {
            $lines[] = "\n<b>Top Pages:</b>";
            foreach ($topPages as $row) {
                $lines[] = '• <code>'.$this->escape((string) $row->path).'</code> — '.((int) $row->views);
            }
        }

        if ($topSources->isNotEmpty()) {
            $lines[] = "\n<b>Top Sources:</b>";
            foreach ($topSources as $row) {
                $src = trim((string) ($row->lead_source ?? '')) ?: 'Direct';
                $lines[] = '• '.$this->escape($src).' — '.((int) $row->views);
            }
        }

        $lines[] = "\n<a href=\"".$this->escape(url('/admin/analytics')).'">Open Analytics Dashboard</a>';

        return $this->sendMessage(implode("\n", $lines), $cfg['bot_token'], $cfg['chat_id']);
    }

    /**
     * Send an HTML-formatted message via the Telegram Bot API with circuit breaking.
     *
     * @return array{ok: bool, error: ?string}
     */
    public function sendMessage(string $htmlMessage, ?string $overrideToken = null, ?string $overrideChatId = null): array
    {
        $cfg = self::config();
        $token = $overrideToken !== null ? trim($overrideToken) : (string) $cfg['bot_token'];
        $chatId = $overrideChatId !== null ? trim($overrideChatId) : (string) $cfg['chat_id'];

        if ($token === '' || $chatId === '') {
            return ['ok' => false, 'error' => 'Telegram credentials are missing.'];
        }

        $breaker = new CircuitBreaker('telegram_api', failureThreshold: 5, cooldownSeconds: 60);
        if (! $breaker->allowsRequest()) {
            return ['ok' => false, 'error' => 'Telegram API temporarily paused (circuit breaker open). Retry in a minute.'];
        }

        $safeText = Str::limit($htmlMessage, 3900, "\n…");

        try {
            $response = Http::timeout(8)
                ->asForm()
                ->post("https://api.telegram.org/bot{$token}/sendMessage", [
                    'chat_id' => $chatId,
                    'text' => $safeText,
                    'parse_mode' => 'HTML',
                    'disable_web_page_preview' => 'true',
                ]);

            if ($response->successful() && (bool) $response->json('ok', false)) {
                $breaker->recordSuccess();
                OutboundLog::recordSafe('telegram', $chatId, strip_tags(Str::before($safeText, "\n")), 'sent');

                return ['ok' => true, 'error' => null];
            }

            $status = $response->status();
            $description = Str::limit((string) $response->json('description', "HTTP {$status}"), 180, '');

            if ($status >= 500 || $status === 429) {
                $breaker->recordFailure();
            }

            Log::warning('telegram.send_failed', [
                'status' => $status,
                'error_code' => $response->json('error_code'),
            ]);
            OutboundLog::recordSafe('telegram', $chatId, strip_tags(Str::before($safeText, "\n")), 'failed', $description);

            return ['ok' => false, 'error' => "Telegram rejected message ({$description})."];
        } catch (\Throwable $e) {
            $breaker->recordFailure($e);
            Log::warning('telegram.send_exception', [
                'exception' => $e::class,
            ]);
            OutboundLog::recordSafe('telegram', $chatId, strip_tags(Str::before($safeText, "\n")), 'failed', $e::class);

            return ['ok' => false, 'error' => 'Could not reach Telegram API. Verify outbound HTTPS access and Bot Token.'];
        }
    }

    public function detectClientSummary(string $userAgent): string
    {
        if (trim($userAgent) === '') {
            return 'Unknown Device';
        }

        $device = 'Desktop';
        if (preg_match('/(ipad|tablet|playbook|silk)/i', $userAgent)) {
            $device = 'Tablet';
        } elseif (preg_match('/(mobi|iphone|android.*mobile|windows phone)/i', $userAgent)) {
            $device = 'Mobile';
        }

        $os = match (true) {
            (bool) preg_match('/windows nt/i', $userAgent) => 'Windows',
            (bool) preg_match('/iphone|ipad|ipod/i', $userAgent) => 'iOS',
            (bool) preg_match('/android/i', $userAgent) => 'Android',
            (bool) preg_match('/mac os x|macintosh/i', $userAgent) => 'macOS',
            (bool) preg_match('/linux/i', $userAgent) => 'Linux',
            default => 'Other OS',
        };

        $browser = match (true) {
            (bool) preg_match('/edg\//i', $userAgent) => 'Edge',
            (bool) preg_match('/opr\/|opera/i', $userAgent) => 'Opera',
            (bool) preg_match('/chrome\/|crios\//i', $userAgent) => 'Chrome',
            (bool) preg_match('/firefox\/|fxios\//i', $userAgent) => 'Firefox',
            (bool) preg_match('/safari\//i', $userAgent) => 'Safari',
            default => 'Browser',
        };

        return "{$device} · {$browser} · {$os}";
    }

    private function describeActivity(string $resourceType, ?string $resourceSlug, string $path): string
    {
        $prettySlug = $resourceSlug ? Str::headline(str_replace('-', ' ', $resourceSlug)) : null;

        return match ($resourceType) {
            'case_study' => 'Viewed Case Study'.($prettySlug ? ": {$prettySlug}" : ''),
            'post' => 'Read Insight'.($prettySlug ? ": {$prettySlug}" : ''),
            'audit' => 'Opened Strategy Audit Form',
            'capabilities' => 'Explored Capabilities Page',
            'process' => 'Viewed Operating Process',
            'about' => 'Viewed About & FAQs',
            default => "Visited {$path}",
        };
    }

    private function escape(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}
