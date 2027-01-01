<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\CaseStudy;
use App\Models\CaseStudyImage;
use App\Models\Post;
use App\Models\Service;
use App\Models\SiteSetting;
use App\Models\Testimonial;
use App\Services\ImageOptimizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class MediaLibraryController extends Controller
{
    public function index(): Response
    {
        $disk = Storage::disk('public');
        $usedPaths = $this->collectReferencedUrls();
        $allFiles = $disk->exists('uploads') ? $disk->allFiles('uploads') : [];

        $items = [];
        foreach ($allFiles as $relPath) {
            $normalized = str_replace('\\', '/', $relPath);
            // Hide auto-generated responsive variant siblings (-480w.webp, -800w.webp)
            if (preg_match('/-(480|800)w\.webp$/i', $normalized) === 1) {
                continue;
            }
            if (! preg_match('/\.(webp|png|jpg|jpeg|ico)$/i', $normalized)) {
                continue;
            }

            $publicUrl = '/storage/'.$normalized;
            $folder = trim(dirname($normalized), '.');
            $variants = ImageOptimizer::existingVariantWidths($publicUrl);

            $items[] = [
                'path' => $normalized,
                'url' => $publicUrl,
                'filename' => basename($normalized),
                'folder' => $folder,
                'size_bytes' => $disk->size($normalized),
                'modified_at' => date('c', $disk->lastModified($normalized)),
                'variants_count' => count($variants),
                'in_use' => in_array($publicUrl, $usedPaths, true),
            ];
        }

        usort($items, fn (array $a, array $b) => strcmp($b['modified_at'], $a['modified_at']));

        return Inertia::render('Admin/MediaLibrary', [
            'files' => $items,
            'stats' => [
                'total' => count($items),
                'in_use' => count(array_filter($items, fn ($i) => $i['in_use'])),
                'unused' => count(array_filter($items, fn ($i) => ! $i['in_use'])),
                'total_bytes' => array_sum(array_column($items, 'size_bytes')),
            ],
        ])->withViewData([
            'seo' => ['title' => 'Media Library | NDC Admin'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'mimetypes:image/jpeg,image/png,image/webp', 'max:4096'],
        ]);

        $url = ImageOptimizer::storeOptimized(
            $request->file('file'),
            'uploads/library',
            deferVariants: false,
            errorKey: 'file'
        );

        AuditLog::record('media.uploaded', null, ['url' => $url], $request->ip());

        return back()->with('success', "Image uploaded to Media Library ({$url}).");
    }

    public function destroy(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'path' => ['required', 'string', 'max:255'],
        ]);

        $normalized = ltrim(str_replace('\\', '/', $validated['path']), '/');
        if (
            ! str_starts_with($normalized, 'uploads/')
            || str_contains($normalized, '..')
            || ! preg_match('#^uploads/[A-Za-z0-9/_-]+\.(webp|png|jpg|jpeg|ico)$#i', $normalized)
        ) {
            return back()->with('error', 'Invalid media file path.');
        }

        $publicUrl = '/storage/'.$normalized;
        if (in_array($publicUrl, $this->collectReferencedUrls(), true)) {
            return back()->with('error', 'Cannot delete an image that is currently referenced by live site content.');
        }

        ImageOptimizer::deleteWithVariants($normalized);
        AuditLog::record('media.deleted', null, ['path' => $normalized], $request->ip());

        return back()->with('success', 'Unused media file deleted.');
    }

    /**
     * @return list<string>
     */
    private function collectReferencedUrls(): array
    {
        $refs = collect()
            ->merge(CaseStudy::withTrashed()->pluck('thumbnail_path'))
            ->merge(CaseStudyImage::query()->pluck('image_path'))
            ->merge(Service::query()->pluck('image_path'))
            ->merge(Post::withTrashed()->pluck('featured_image_path'))
            ->merge(Testimonial::withTrashed()->pluck('avatar_path'))
            ->merge(SiteSetting::query()->whereIn('key', array_keys(SettingController::MEDIA_SLOTS))->pluck('value'))
            ->filter(fn ($v) => is_string($v) && Str::startsWith($v, '/storage/uploads/'))
            ->unique()
            ->values()
            ->all();

        return $refs;
    }
}
