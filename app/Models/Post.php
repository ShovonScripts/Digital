<?php

namespace App\Models;

use App\Models\Concerns\InvalidatesPublicCache;
use App\Services\PublicContentCache;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Post extends Model
{
    use HasFactory, InvalidatesPublicCache, SoftDeletes;

    protected static function invalidatePublicCache(): void
    {
        PublicContentCache::forgetPosts();
    }

    public const STATUS_DRAFT = 'draft';

    public const STATUS_SCHEDULED = 'scheduled';

    public const STATUS_PUBLISHED = 'published';

    public const STATUSES = [
        self::STATUS_DRAFT,
        self::STATUS_SCHEDULED,
        self::STATUS_PUBLISHED,
    ];

    protected $fillable = [
        'slug',
        'title',
        'excerpt',
        'content',
        'featured_image_path',
        'category_id',
        'author_id',
        'author_title',
        'tags',
        'status',
        'published_at',
        'reading_time_minutes',
        'seo_title',
        'seo_description',
        'canonical_url',
    ];

    protected function casts(): array
    {
        return [
            'tags' => 'array',
            'published_at' => 'datetime',
            'reading_time_minutes' => 'integer',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(BlogCategory::class, 'category_id');
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    /**
     * Articles visible publicly:
     * - Published (immediately or whose publish time has passed)
     * - Scheduled whose publish timestamp is now or in the past (zero-cron compatible)
     */
    public function scopeLive(Builder $query): Builder
    {
        $now = now();

        return $query->where(function (Builder $q) use ($now) {
            $q->where(function (Builder $pub) use ($now) {
                $pub->where('status', self::STATUS_PUBLISHED)
                    ->where(function (Builder $t) use ($now) {
                        $t->whereNull('published_at')->orWhere('published_at', '<=', $now);
                    });
            })->orWhere(function (Builder $sched) use ($now) {
                $sched->where('status', self::STATUS_SCHEDULED)
                    ->whereNotNull('published_at')
                    ->where('published_at', '<=', $now);
            });
        })->orderByDesc('published_at')->orderByDesc('id');
    }

    public function isLive(): bool
    {
        if ($this->trashed()) {
            return false;
        }

        if ($this->status === self::STATUS_PUBLISHED) {
            return $this->published_at === null || $this->published_at->lte(now());
        }

        if ($this->status === self::STATUS_SCHEDULED) {
            return $this->published_at !== null && $this->published_at->lte(now());
        }

        return false;
    }

    public static function calculateReadingTime(string $markdown): int
    {
        $plain = preg_replace('/```[\s\S]*?```/', ' ', $markdown) ?? $markdown;
        $plain = preg_replace('/[#*_`>\[\]()!\-]+/', ' ', $plain) ?? $plain;
        $text = strip_tags($plain);
        $count = preg_match_all('/[\p{L}\p{M}\p{N}]+/u', $text);
        $words = $count === false ? str_word_count($text) : $count;

        return max(1, (int) ceil($words / 220));
    }
}
