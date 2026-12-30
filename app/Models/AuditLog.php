<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

class AuditLog extends Model
{
    public $timestamps = false;

    private static ?int $lastWarnedAt = null;

    protected $fillable = [
        'user_id',
        'action',
        'auditable_type',
        'auditable_id',
        'changes',
        'ip_address',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'changes' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public static function record(
        string $action,
        ?Model $model = null,
        array $changes = [],
        ?string $ip = null
    ): void {
        try {
            static::create([
                'user_id' => Auth::id(),
                'action' => $action,
                'auditable_type' => $model ? class_basename($model) : null,
                'auditable_id' => $model?->getKey(),
                'changes' => $changes ?: null,
                'ip_address' => $ip ?? request()?->ip(),
                'created_at' => now(),
            ]);
        } catch (\Throwable $e) {
            // Never break business operations if audit logging table isn't migrated yet;
            // rate-limit the warning per worker to avoid log storms.
            $now = time();
            if (self::$lastWarnedAt === null || ($now - self::$lastWarnedAt) >= 300) {
                self::$lastWarnedAt = $now;
                Log::warning('audit_log.write_failed', [
                    'action' => $action,
                    'exception' => $e::class,
                ]);
            }
        }
    }
}
