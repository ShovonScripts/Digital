<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CaseStudy extends Model
{
    use HasFactory;

    protected $fillable = [
        'slug',
        'title',
        'client_sector',
        'category',
        'disciplines',
        'summary',
        'challenge',
        'diagnosis',
        'execution',
        'metrics',
        'thumbnail_path',
        'video_url',
        'is_featured',
        'is_published',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'disciplines' => 'array',
            'metrics' => 'array',
            'is_featured' => 'boolean',
            'is_published' => 'boolean',
            'sort_order' => 'integer',
        ];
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
