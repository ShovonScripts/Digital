<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Client extends Model
{
    use HasFactory, SoftDeletes;

    public const STATUS_ONBOARDING = 'onboarding';

    public const STATUS_ACTIVE = 'active';

    public const STATUS_PAUSED = 'paused';

    public const STATUS_ARCHIVED = 'archived';

    public const STATUSES = [
        self::STATUS_ONBOARDING => 'Onboarding',
        self::STATUS_ACTIVE => 'Active Partner',
        self::STATUS_PAUSED => 'Paused',
        self::STATUS_ARCHIVED => 'Archived',
    ];

    public const CURRENCIES = ['GBP', 'USD', 'EUR', 'BDT'];

    protected $fillable = [
        'client_code',
        'company_name',
        'legal_name',
        'industry',
        'primary_email',
        'phone',
        'website_url',
        'billing_address',
        'country_code',
        'currency',
        'tax_vat_number',
        'status',
        'account_manager_id',
        'source_consultation_id',
        'internal_notes',
    ];

    public function accountManager(): BelongsTo
    {
        return $this->belongsTo(User::class, 'account_manager_id');
    }

    public function sourceConsultation(): BelongsTo
    {
        return $this->belongsTo(ConsultationRequest::class, 'source_consultation_id');
    }

    public function contacts(): HasMany
    {
        return $this->hasMany(ClientContact::class)->orderByDesc('is_primary')->orderBy('full_name');
    }

    public function portalUsers(): HasMany
    {
        return $this->hasMany(User::class, 'client_id');
    }

    public function proposals(): HasMany
    {
        return $this->hasMany(Proposal::class)->latest('id');
    }

    public static function generateClientCode(): string
    {
        $maxId = (int) (static::withTrashed()->max('id') ?? 0);
        $seq = $maxId + 1;

        do {
            $code = sprintf('NDC-CL-%04d', $seq);
            $seq++;
        } while (static::withTrashed()->where('client_code', $code)->exists());

        return $code;
    }
}
