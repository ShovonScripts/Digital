<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class OutboundLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'channel',
        'recipient',
        'subject',
        'status',
        'error_message',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }

    public static function recordSafe(
        string $channel,
        string $recipient,
        string $subject,
        string $status,
        ?string $errorMessage = null
    ): void {
        try {
            if (! Schema::hasTable('outbound_logs')) {
                return;
            }

            static::create([
                'channel' => Str::limit($channel, 24, ''),
                'recipient' => Str::limit(self::maskRecipient($recipient), 120, ''),
                'subject' => Str::limit($subject, 200, ''),
                'status' => Str::limit($status, 20, ''),
                'error_message' => $errorMessage ? Str::limit($errorMessage, 255, '') : null,
                'created_at' => now(),
            ]);
        } catch (\Throwable) {
            // Telemetry logging must never interrupt outbound mail/notifications.
        }
    }

    private static function maskRecipient(string $recipient): string
    {
        $trimmed = trim($recipient);
        if (str_contains($trimmed, '@')) {
            [$local, $domain] = explode('@', $trimmed, 2);
            $visible = substr($local, 0, min(2, strlen($local)));

            return "{$visible}***@{$domain}";
        }

        if (strlen($trimmed) > 6) {
            return '***'.substr($trimmed, -4);
        }

        return $trimmed;
    }
}
