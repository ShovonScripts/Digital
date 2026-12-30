<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Auth;

class AuditLog extends Model
{
    public $timestamps = false;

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
        } catch (\Throwable) {
            // Never break business operations if audit logging table isn't migrated yet
        }
    }
}
