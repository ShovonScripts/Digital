<?php

namespace App\Models;

use App\Models\Concerns\InvalidatesPublicCache;
use App\Services\PublicContentCache;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class CaseStudy extends Model
{
    use HasFactory, InvalidatesPublicCache, SoftDeletes;

    protected static function invalidatePublicCache(): void
    {
        PublicContentCache::forgetCaseStudies();
    }

    protected $fillable = [
        'slug',
        'title',
        'client_sector',
        'client_name',
        'client_website',
        'category',
        'disciplines',
        'technologies',
        'summary',
        'challenge',
        'diagnosis',
        'execution',
        'results',
        'metrics',
        'thumbnail_path',
        'video_url',
        'seo_title',
        'seo_description',
        'is_featured',
        'is_published',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'disciplines' => 'array',
            'technologies' => 'array',
            'metrics' => 'array',
            'is_featured' => 'boolean',
            'is_published' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function images(): HasMany
    {
        return $this->hasMany(CaseStudyImage::class)->orderBy('sort_order')->orderBy('id');
    }

    public function scopePublished($query)
    {
        return $query->where('is_published', true)->orderBy('sort_order');
    }

    public function scopeFeatured($query)
    {
        return $query->published()->where('is_featured', true);
    }
}
