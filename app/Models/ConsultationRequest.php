<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class ConsultationRequest extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'reference_code',
        'full_name',
        'email',
        'company_name',
        'website_url',
        'whatsapp_phone',
        'business_stage',
        'selected_disciplines',
        'budget_tier',
        'timeline',
        'brief',
        'preferred_channel',
        'status',
        'assigned_to',
        'consultant_notes',
        'ip_address',
    ];

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    protected function casts(): array
    {
        return [
            'selected_disciplines' => 'array',
        ];
    }

    public static function generateReferenceCode(): string
    {
        $year = now()->format('Y');

        do {
            $code = sprintf('NDC-%s-%s', $year, Str::upper(Str::random(4)));
        } while (static::where('reference_code', $code)->exists());

        return $code;
    }

    public const STATUSES = [
        'new' => 'New Inquiry',
        'contacted' => 'Contacted',
        'qualified' => 'Qualified',
        'proposal_sent' => 'Proposal Sent',
        'won' => 'Won',
        'archived' => 'Archived',
    ];
}
