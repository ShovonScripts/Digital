<?php

namespace App\Models;

use App\Models\Concerns\InvalidatesPublicCache;
use App\Services\PublicContentCache;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LegalPage extends Model
{
    use HasFactory, InvalidatesPublicCache;

    protected static function invalidatePublicCache(): void
    {
        PublicContentCache::forgetCmsContent();
    }

    protected $fillable = [
        'slug',
        'title',
        'body_markdown',
        'seo_title',
        'seo_description',
    ];
}
