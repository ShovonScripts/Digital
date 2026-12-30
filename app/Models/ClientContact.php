<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClientContact extends Model
{
    use HasFactory;

    protected $fillable = [
        'client_id',
        'user_id',
        'full_name',
        'job_title',
        'email',
        'phone',
        'is_primary',
        'is_billing_contact',
        'portal_access_enabled',
    ];

    protected function casts(): array
    {
        return [
            'is_primary' => 'boolean',
            'is_billing_contact' => 'boolean',
            'portal_access_enabled' => 'boolean',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
