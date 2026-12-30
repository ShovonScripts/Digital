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

    private const MAX_SOURCE_DIMENSION = 8000;

    private const MAX_SOURCE_PIXELS = 25_000_000;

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
        bool $deferVariants = false,
        string $errorKey = 'thumbnail'
    ): string {
        if (! function_exists('imagecreatefromstring') || ! function_exists('imagewebp')) {
            throw ValidationException::withMessages([
                $errorKey => 'Server image processing (GD WebP) is unavailable.',
            ]);
        }

        $raw = @file_get_contents($file->getRealPath());
        if ($raw === false || $raw === '') {
            throw ValidationException::withMessages([
                $errorKey => 'The uploaded image could not be read.',
            ]);
        }

        // Guard against decompression bombs before decoding full pixel buffers in GD.
        $meta = @getimagesizefromstring($raw);
        if (! is_array($meta) || empty($meta[0]) || empty($meta[1])) {
            throw ValidationException::withMessages([
                $errorKey => 'The uploaded file is not a valid readable JPEG, PNG, or WebP image.',
            ]);
        }

        $probeWidth = (int) $meta[0];
        $probeHeight = (int) $meta[1];
        if (
            $probeWidth > self::MAX_SOURCE_DIMENSION
            || $probeHeight > self::MAX_SOURCE_DIMENSION
            || ($probeWidth * $probeHeight) > self::MAX_SOURCE_PIXELS
        ) {
            throw ValidationException::withMessages([
                $errorKey => 'The uploaded image dimensions are too large. Please resize below 8000px (25 MP).',
            ]);
        }

        $source = @imagecreatefromstring($raw);
        if (! $source) {
            throw ValidationException::withMessages([
                $errorKey => 'The uploaded file is not a valid readable JPEG, PNG, or WebP image.',
            ]);
        }

        $source = self::applyJpegExifOrientation($source, $file->getRealPath(), $meta[2] ?? null);

        $origWidth = imagesx($source);
        $origHeight = imagesy($source);

        if ($origWidth <= 0 || $origHeight <= 0) {
            imagedestroy($source);
            throw ValidationException::withMessages([
                $errorKey => 'The uploaded image has invalid dimensions.',
            ]);
        }

        $primaryImage = self::resizeOrNormalize($source, $origWidth, $origHeight, $maxWidth);
        $primaryWidth = imagesx($primaryImage);
        $primaryHeight = imagesy($primaryImage);

        $webpBytes = self::encodeWebp($primaryImage, $quality);
        if (! $webpBytes) {
            imagedestroy($primaryImage);
            throw ValidationException::withMessages([
                $errorKey => 'The uploaded image could not be safely re-encoded.',
            ]);
        }

        $basePath = trim($directory, '/').'/'.Str::ulid();
        $primaryFilename = "{$basePath}.webp";
        $disk = Storage::disk('public');
        $disk->put($primaryFilename, $webpBytes);

        $needsVariants = $primaryWidth > min(self::RESPONSIVE_WIDTHS);

        if ($deferVariants && $needsVariants) {
            imagedestroy($primaryImage);
            GenerateResponsiveImageVariantsJob::dispatch($primaryFilename, $quality);
        } else {
            if ($needsVariants) {
                self::writeVariantFiles($disk, $basePath, $primaryImage, $primaryWidth, $primaryHeight, $quality);
            }
            imagedestroy($primaryImage);
        }

        return '/storage/'.$primaryFilename;
    }

    private static function applyJpegExifOrientation(\GdImage $image, string|false $realPath, ?int $imageType): \GdImage
    {
        if ($imageType !== IMAGETYPE_JPEG || ! $realPath || ! function_exists('exif_read_data')) {
            return $image;
        }

        $exif = @exif_read_data($realPath);
        $orientation = (int) ($exif['Orientation'] ?? 1);

        $degrees = match ($orientation) {
            3 => 180,
            6 => -90,
            8 => 90,
            default => 0,
        };

        if ($degrees === 0) {
            return $image;
        }

        $rotated = @imagerotate($image, $degrees, 0);
        if ($rotated instanceof \GdImage) {
            imagedestroy($image);

            return $rotated;
        }

        return $image;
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
     * Return existing responsive WebP sibling widths for a stored public URL (e.g. [480, 800]).
     *
     * @return list<int>
     */
    public static function existingVariantWidths(?string $publicUrl): array
    {
        if (! is_string($publicUrl) || ! preg_match('#^/storage/(uploads/.+)\.webp$#i', $publicUrl, $matches)) {
            return [];
        }

        $basePath = $matches[1];
        if (str_contains($basePath, '..')) {
            return [];
        }

        $disk = Storage::disk('public');
        $found = [];
        foreach (self::RESPONSIVE_WIDTHS as $width) {
            if ($disk->exists("{$basePath}-{$width}w.webp")) {
                $found[] = $width;
            }
        }

        return $found;
    }

    /**
     * Remove a stored primary WebP image and any generated responsive sibling files.
     */
    public static function deleteWithVariants(string $relativePath): void
    {
        $normalized = ltrim(str_replace('\\', '/', $relativePath), '/');
        if ($normalized === '' || str_contains($normalized, '..')) {
            return;
        }

        $disk = Storage::disk('public');
        $candidates = [$normalized];

        if (str_ends_with($normalized, '.webp')) {
            $base = substr($normalized, 0, -5);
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
