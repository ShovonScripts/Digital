<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ImageOptimizer
{
    /**
     * Strictly decode via GD, resize (max 1600px wide), re-encode to WebP
     * (stripping EXIF/GPS metadata), and store on the public disk.
     * Rejects corrupted or polyglot uploads rather than storing raw bytes.
     */
    public static function storeOptimized(UploadedFile $file, string $directory = 'uploads/work', int $maxWidth = 1600, int $quality = 82): string
    {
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

        if ($origWidth > $maxWidth) {
            $newWidth = $maxWidth;
            $newHeight = max(1, (int) round(($origHeight / $origWidth) * $newWidth));
            $canvas = imagecreatetruecolor($newWidth, $newHeight);
            imagealphablending($canvas, false);
            imagesavealpha($canvas, true);
            imagecopyresampled($canvas, $source, 0, 0, 0, 0, $newWidth, $newHeight, $origWidth, $origHeight);
            imagedestroy($source);
            $outputImage = $canvas;
        } else {
            imagepalettetotruecolor($source);
            imagealphablending($source, true);
            imagesavealpha($source, true);
            $outputImage = $source;
        }

        ob_start();
        $encoded = imagewebp($outputImage, null, $quality);
        $webpBytes = ob_get_clean();
        imagedestroy($outputImage);

        if (! $encoded || ! $webpBytes) {
            throw ValidationException::withMessages([
                'thumbnail' => 'The uploaded image could not be safely re-encoded.',
            ]);
        }

        $filename = trim($directory, '/').'/'.Str::ulid().'.webp';
        Storage::disk('public')->put($filename, $webpBytes);

        return '/storage/'.$filename;
    }
}
