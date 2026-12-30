<?php

namespace App\Models\Concerns;

use Illuminate\Support\Facades\DB;

trait InvalidatesPublicCache
{
    protected static function bootInvalidatesPublicCache(): void
    {
        $invalidate = static function (): void {
            DB::afterCommit(static fn () => static::invalidatePublicCache());
        };

        static::saved($invalidate);
        static::deleted($invalidate);

        if (method_exists(static::class, 'restored')) {
            static::restored($invalidate);
        }

        if (method_exists(static::class, 'forceDeleted')) {
            static::forceDeleted($invalidate);
        }
    }

    abstract protected static function invalidatePublicCache(): void;
}
