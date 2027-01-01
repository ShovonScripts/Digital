<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Crypt;

class Proposal extends Model
{
    use HasFactory, SoftDeletes;

    public const STATUS_DRAFT = 'draft';

    public const STATUS_SENT = 'sent';

    public const STATUS_VIEWED = 'viewed';

    public const STATUS_REVISION_REQUESTED = 'revision_requested';

    public const STATUS_ACCEPTED = 'accepted';

    public const STATUS_DECLINED = 'declined';

    public const STATUS_EXPIRED = 'expired';

    public const STATUSES = [
        self::STATUS_DRAFT => 'Draft',
        self::STATUS_SENT => 'Sent to Client',
        self::STATUS_VIEWED => 'Viewed by Client',
        self::STATUS_REVISION_REQUESTED => 'Revision Requested',
        self::STATUS_ACCEPTED => 'Accepted',
        self::STATUS_DECLINED => 'Declined',
        self::STATUS_EXPIRED => 'Expired',
    ];

    protected $fillable = [
        'proposal_number',
        'version',
        'parent_proposal_id',
        'client_id',
        'consultation_request_id',
        'created_by',
        'title',
        'executive_summary',
        'scope_markdown',
        'terms_conditions',
        'currency',
        'subtotal_minor',
        'discount_minor',
        'tax_rate',
        'tax_minor',
        'total_minor',
        'status',
        'share_enabled',
        'share_token_hash',
        'share_token_encrypted',
        'stripe_payment_url',
        'valid_until',
        'sent_at',
        'viewed_at',
        'accepted_at',
        'accepted_by_name',
        'accepted_by_user_id',
        'accepted_ip',
        'client_feedback',
    ];

    protected $hidden = [
        'share_token_hash',
        'share_token_encrypted',
    ];

    protected function casts(): array
    {
        return [
            'share_enabled' => 'boolean',
            'version' => 'integer',
            'subtotal_minor' => 'integer',
            'discount_minor' => 'integer',
            'tax_rate' => 'float',
            'tax_minor' => 'integer',
            'total_minor' => 'integer',
            'valid_until' => 'date',
            'sent_at' => 'datetime',
            'viewed_at' => 'datetime',
            'accepted_at' => 'datetime',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function parentProposal(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_proposal_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(ProposalItem::class)->orderBy('sort_order')->orderBy('id');
    }

    public function isEditable(): bool
    {
        return $this->status === self::STATUS_DRAFT;
    }

    public function isExpired(): bool
    {
        if ($this->status === self::STATUS_EXPIRED) {
            return true;
        }

        return in_array($this->status, [self::STATUS_SENT, self::STATUS_VIEWED], true)
            && $this->valid_until !== null
            && $this->valid_until->lt(now()->startOfDay());
    }

    public function effectiveStatus(): string
    {
        return $this->isExpired() ? self::STATUS_EXPIRED : $this->status;
    }

    public function decryptedShareToken(): ?string
    {
        if (! $this->share_enabled || empty($this->share_token_encrypted)) {
            return null;
        }

        try {
            $token = Crypt::decryptString((string) $this->share_token_encrypted);

            return $token !== '' ? $token : null;
        } catch (\Throwable) {
            return null;
        }
    }

    public function shareUrl(): ?string
    {
        $token = $this->decryptedShareToken();

        return $token ? url("/p/{$token}") : null;
    }

    public function canClientRespond(): bool
    {
        if ($this->isExpired()) {
            return false;
        }

        return in_array($this->status, [self::STATUS_SENT, self::STATUS_VIEWED, self::STATUS_REVISION_REQUESTED], true);
    }

    public static function generateProposalNumber(): string
    {
        $year = now()->format('Y');
        $seq = (int) (static::withTrashed()->max('id') ?? 0) + 1;

        do {
            $number = sprintf('PROP-%s-%04d', $year, $seq);
            $seq++;
        } while (static::withTrashed()->where('proposal_number', $number)->exists());

        return $number;
    }
}
