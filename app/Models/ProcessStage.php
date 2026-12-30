<?php

namespace App\Models;

use App\Models\Concerns\InvalidatesPublicCache;
use App\Services\PublicContentCache;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ProcessStage extends Model
{
    use HasFactory, InvalidatesPublicCache;

    protected static function invalidatePublicCache(): void
    {
        PublicContentCache::forgetCmsContent();
    }

    protected $fillable = [
        'step_number',
        'title',
        'duration_label',
        'window_label',
        'home_summary',
        'process_summary',
        'outputs',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'outputs' => 'array',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true)->orderBy('sort_order')->orderBy('id');
    }
}
