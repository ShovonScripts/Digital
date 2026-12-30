<?php

namespace App\Models;

use App\Models\Concerns\InvalidatesPublicCache;
use App\Services\PublicContentCache;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EngagementModel extends Model
{
    use HasFactory, InvalidatesPublicCache;

    protected static function invalidatePublicCache(): void
    {
        PublicContentCache::forgetCmsContent();
    }

    protected $fillable = [
        'code',
        'name',
        'cadence',
        'ideal_for',
        'includes',
        'default_disciplines',
        'default_budget_tier',
        'default_timeline',
        'is_highlighted',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'includes' => 'array',
            'default_disciplines' => 'array',
            'is_highlighted' => 'boolean',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true)->orderBy('sort_order')->orderBy('id');
    }
}
