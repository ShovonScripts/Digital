<?php

namespace App\Models;

use App\Models\Concerns\InvalidatesPublicCache;
use App\Services\PublicContentCache;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class WorkCategory extends Model
{
    use HasFactory, InvalidatesPublicCache;

    protected static function invalidatePublicCache(): void
    {
        PublicContentCache::forgetWorkCategories();
    }

    protected $fillable = [
        'slug',
        'name',
        'short_label',
        'description',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
        ];
    }
}
