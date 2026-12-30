<?php

namespace App\Jobs;

use App\Services\ImageOptimizer;
use App\Services\PublicContentCache;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\Log;

class GenerateResponsiveImageVariantsJob implements ShouldBeUnique, ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable;

    public int $tries = 3;

    public int $timeout = 60;

    public int $uniqueFor = 300;

    public function __construct(
        public readonly string $relativePath,
        public readonly int $quality = 80
    ) {
        $this->onQueue('media');
        $this->afterCommit();
    }

    /**
     * @return list<int>
     */
    public function backoff(): array
    {
        return [10, 30, 90];
    }

    public function uniqueId(): string
    {
        return sha1($this->relativePath);
    }

    public function handle(): void
    {
        $created = ImageOptimizer::generateVariants($this->relativePath, $this->quality);

        if ($created > 0) {
            if (str_starts_with($this->relativePath, 'uploads/work')) {
                PublicContentCache::forgetCaseStudies();
            } elseif (str_starts_with($this->relativePath, 'uploads/insights')) {
                PublicContentCache::forgetPosts();
            }
        }
    }

    public function failed(\Throwable $e): void
    {
        Log::error('media.variants_failed', [
            'relative_path' => $this->relativePath,
            'exception' => $e::class,
            'error' => $e->getMessage(),
        ]);
    }
}
