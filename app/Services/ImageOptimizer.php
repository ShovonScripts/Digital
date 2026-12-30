<?php

namespace App\Services;

use App\Jobs\GenerateResponsiveImageVariantsJob;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ImageOptimizer
{
    /**
     * Responsive width breakpoints generated alongside uploaded images (when smaller than output width).
     *
     * @var list<int>
     */
    public const RESPONSIVE_WIDTHS = [480, 800];

    /**
     * Strictly decode via GD, resize (max $maxWidth wide), re-encode to WebP
     * (stripping EXIF/GPS metadata), and store on the public disk.
     * When $deferVariants is true, responsive WebP siblings are generated via a queued job.
     * Returns the primary URL unchanged.
     */
    public static function storeOptimized(
        UploadedFile $file,
        string $directory = 'uploads/work',
        int $maxWidth = 1600,
        int $quality = 80,
        bool $deferVariants = false
    ): string {
        if (! function_exists('imagecreatefromstring') || ! function_exists('imagewebp')) {
            throw ValidationException::withMessages([
                'thumbnail' => 'Server image processing (GD WebP) is unavailable.',
            ]);
        }

        $raw = @file_get_contents($file->getRealPath());
        if ($raw === false || $raw === '') {
            throw ValidationException::withMessages([
                'thumbnail' => 'The uploaded image could not be read.',
            ]);
        }

        $source = @imagecreatefromstring($raw);
        if (! $source) {
            throw ValidationException::withMessages([
                'thumbnail' => 'The uploaded file is not a valid readable JPEG, PNG, or WebP image.',
            ]);
        }

        $origWidth = imagesx($source);
        $origHeight = imagesy($source);

        if ($origWidth <= 0 || $origHeight <= 0) {
            imagedestroy($source);
            throw ValidationException::withMessages([
                'thumbnail' => 'The uploaded image has invalid dimensions.',
            ]);
        }

        $primaryImage = self::resizeOrNormalize($source, $origWidth, $origHeight, $maxWidth);
        $primaryWidth = imagesx($primaryImage);
        $primaryHeight = imagesy($primaryImage);

        $webpBytes = self::encodeWebp($primaryImage, $quality);
        if (! $webpBytes) {
            imagedestroy($primaryImage);
            throw ValidationException::withMessages([
                'thumbnail' => 'The uploaded image could not be safely re-encoded.',
            ]);
        }

        $basePath = trim($directory, '/').'/'.Str::ulid();
        $primaryFilename = "{$basePath}.webp";
        $disk = Storage::disk('public');
        $disk->put($primaryFilename, $webpBytes);

        if ($deferVariants) {
            imagedestroy($primaryImage);
            GenerateResponsiveImageVariantsJob::dispatch($primaryFilename, $quality);
        } else {
            self::writeVariantFiles($disk, $basePath, $primaryImage, $primaryWidth, $primaryHeight, $quality);
            imagedestroy($primaryImage);
        }

        return '/storage/'.$primaryFilename;
    }

    /**
     * Idempotently generate missing responsive WebP siblings for an already-stored image.
     */
    public static function generateVariants(string $relativePath, int $quality = 80): int
    {
        if (! str_ends_with($relativePath, '.webp')) {
            return 0;
        }

        if (! function_exists('imagecreatefromstring') || ! function_exists('imagewebp')) {
            return 0;
        }

        $disk = Storage::disk('public');
        if (! $disk->exists($relativePath)) {
            return 0;
        }

        $basePath = substr($relativePath, 0, -5);
        $missingWidths = [];
        foreach (self::RESPONSIVE_WIDTHS as $targetWidth) {
            if (! $disk->exists("{$basePath}-{$targetWidth}w.webp")) {
                $missingWidths[] = $targetWidth;
            }
        }

        if ($missingWidths === []) {
            return 0;
        }

        $raw = $disk->get($relativePath);
        if (! is_string($raw) || $raw === '') {
            return 0;
        }

        $primaryImage = @imagecreatefromstring($raw);
        if (! $primaryImage) {
            return 0;
        }

        $created = self::writeVariantFiles(
            $disk,
            $basePath,
            $primaryImage,
            imagesx($primaryImage),
            imagesy($primaryImage),
            $quality,
            $missingWidths
        );

        imagedestroy($primaryImage);

        return $created;
    }

    /**
     * @param  list<int>|null  $widths
     */
    private static function writeVariantFiles(
        $disk,
        string $basePath,
        \GdImage $primaryImage,
        int $primaryWidth,
        int $primaryHeight,
        int $quality,
        ?array $widths = null
    ): int {
        $created = 0;
        $targets = $widths ?? self::RESPONSIVE_WIDTHS;

        foreach ($targets as $targetWidth) {
            if ($primaryWidth <= $targetWidth) {
                continue;
            }

            $variantHeight = max(1, (int) round(($primaryHeight / $primaryWidth) * $targetWidth));
            $variantCanvas = imagecreatetruecolor($targetWidth, $variantHeight);
            imagealphablending($variantCanvas, false);
            imagesavealpha($variantCanvas, true);
            imagecopyresampled($variantCanvas, $primaryImage, 0, 0, 0, 0, $targetWidth, $variantHeight, $primaryWidth, $primaryHeight);

            $variantBytes = self::encodeWebp($variantCanvas, $quality);
            imagedestroy($variantCanvas);

            if ($variantBytes) {
                $disk->put("{$basePath}-{$targetWidth}w.webp", $variantBytes);
                $created++;
            }
        }

        return $created;
    }

    /**
     * Remove a stored primary WebP image and any generated responsive sibling files.
     */
    public static function deleteWithVariants(string $relativePath): void
    {
        $disk = Storage::disk('public');
        $candidates = [$relativePath];

        if (str_ends_with($relativePath, '.webp')) {
            $base = substr($relativePath, 0, -5);
            foreach (self::RESPONSIVE_WIDTHS as $width) {
                $candidates[] = "{$base}-{$width}w.webp";
            }
        }

        $disk->delete($candidates);
    }

    private static function resizeOrNormalize(\GdImage $source, int $origWidth, int $origHeight, int $maxWidth): \GdImage
    {
        if ($origWidth > $maxWidth) {
            $newWidth = $maxWidth;
            $newHeight = max(1, (int) round(($origHeight / $origWidth) * $newWidth));
            $canvas = imagecreatetruecolor($newWidth, $newHeight);
            imagealphablending($canvas, false);
            imagesavealpha($canvas, true);
            imagecopyresampled($canvas, $source, 0, 0, 0, 0, $newWidth, $newHeight, $origWidth, $origHeight);
            imagedestroy($source);

            return $canvas;
        }

        imagepalettetotruecolor($source);
        imagealphablending($source, true);
        imagesavealpha($source, true);

        return $source;
    }

    private static function encodeWebp(\GdImage $image, int $quality): ?string
    {
        ob_start();
        $encoded = imagewebp($image, null, $quality);
        $bytes = ob_get_clean();

        return ($encoded && $bytes) ? $bytes : null;
    }
}
