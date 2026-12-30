<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\CaseStudy;
use App\Models\CaseStudyImage;
use App\Services\ImageOptimizer;
use App\Services\PublicContentCache;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CaseStudyController extends Controller
{
    private const ALLOWED_STATIC_THUMBNAILS = [
        '/images/ndc/hero-boardroom.webp',
        '/images/ndc/pillar-video.webp',
        '/images/ndc/pillar-design.webp',
        '/images/ndc/pillar-engineering.webp',
        '/images/ndc/work-brand-system.webp',
        '/images/ndc/work-cinema-set.webp',
        '/images/ndc/work-digital-platform.webp',
    ];

    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', CaseStudy::class);

        $showTrashed = $request->boolean('trashed');
        $query = $showTrashed
            ? CaseStudy::onlyTrashed()->with('images')->latest('deleted_at')
            : CaseStudy::with('images')->orderBy('sort_order')->latest();

        return Inertia::render('Admin/CaseStudies', [
            'caseStudies' => $query->get(),
            'trashedCount' => CaseStudy::onlyTrashed()->count(),
            'showTrashed' => $showTrashed,
            'staticThumbnails' => self::ALLOWED_STATIC_THUMBNAILS,
        ])->withViewData([
            'seo' => ['title' => 'Work & Case Studies | NDC Admin'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', CaseStudy::class);

        $data = $this->validateCaseStudy($request);
        $data['slug'] = $this->uniqueSlug(($data['slug'] ?? '') ?: $data['title']);
        $data['metrics'] = $this->cleanMetrics($data['metrics'] ?? []);
        $data['technologies'] = $this->cleanStringList($data['technologies'] ?? []);

        if ($request->hasFile('thumbnail')) {
            $data['thumbnail_path'] = ImageOptimizer::storeOptimized($request->file('thumbnail'), 'uploads/work');
        } elseif (! empty($data['thumbnail_path']) && in_array($data['thumbnail_path'], self::ALLOWED_STATIC_THUMBNAILS, true)) {
            // Validated against strict static allowlist
        } else {
            $data['thumbnail_path'] = '/images/ndc/work-brand-system.webp';
        }

        $galleryFiles = $request->file('gallery_uploads', []);
        unset($data['thumbnail'], $data['gallery_uploads']);

        $created = DB::transaction(function () use ($data, $galleryFiles) {
            $model = CaseStudy::create($data);

            $order = 1;
            foreach ($galleryFiles as $file) {
                $path = ImageOptimizer::storeOptimized($file, 'uploads/work/gallery');
                $model->images()->create([
                    'image_path' => $path,
                    'alt_text' => $model->title.' — Project Visual '.$order,
                    'sort_order' => $order,
                ]);
                $order++;
            }

            AuditLog::record('case_study.created', $model, [
                'title' => $model->title,
                'gallery_count' => count($galleryFiles),
            ]);

            return $model;
        });

        PublicContentCache::clear();

        return back()->with('success', "Case study \"{$created->title}\" created and live cache refreshed.");
    }

    public function update(Request $request, CaseStudy $caseStudy): RedirectResponse
    {
        Gate::authorize('update', $caseStudy);

        $data = $this->validateCaseStudy($request, $caseStudy->id);
        $data['slug'] = $this->uniqueSlug(($data['slug'] ?? '') ?: $data['title'], $caseStudy->id);
        $data['metrics'] = $request->has('metrics')
            ? $this->cleanMetrics($data['metrics'] ?? [])
            : ($caseStudy->metrics ?? []);
        $data['technologies'] = $request->has('technologies')
            ? $this->cleanStringList($data['technologies'] ?? [])
            : ($caseStudy->technologies ?? []);

        $oldUploadToDelete = null;

        if ($request->hasFile('thumbnail')) {
            $newPath = ImageOptimizer::storeOptimized($request->file('thumbnail'), 'uploads/work');
            if ($caseStudy->thumbnail_path && preg_match('#^/storage/uploads/work/[A-Za-z0-9_-]+\.webp$#', $caseStudy->thumbnail_path)) {
                $oldUploadToDelete = Str::after($caseStudy->thumbnail_path, '/storage/');
            }
            $data['thumbnail_path'] = $newPath;
        } elseif (! empty($data['thumbnail_path']) && in_array($data['thumbnail_path'], self::ALLOWED_STATIC_THUMBNAILS, true)) {
            // Keep validated static asset selection
        } else {
            $data['thumbnail_path'] = $caseStudy->thumbnail_path;
        }

        $galleryFiles = $request->file('gallery_uploads', []);
        unset($data['thumbnail'], $data['gallery_uploads']);

        DB::transaction(function () use ($caseStudy, $data, $galleryFiles) {
            $caseStudy->update($data);

            if (! empty($galleryFiles)) {
                $nextOrder = ((int) $caseStudy->images()->max('sort_order')) + 1;
                foreach ($galleryFiles as $file) {
                    $path = ImageOptimizer::storeOptimized($file, 'uploads/work/gallery');
                    $caseStudy->images()->create([
                        'image_path' => $path,
                        'alt_text' => $caseStudy->title.' — Project Visual '.$nextOrder,
                        'sort_order' => $nextOrder,
                    ]);
                    $nextOrder++;
                }
            }

            AuditLog::record('case_study.updated', $caseStudy, ['title' => $caseStudy->title]);
        });

        if ($oldUploadToDelete) {
            Storage::disk('public')->delete($oldUploadToDelete);
        }

        PublicContentCache::clear();

        return back()->with('success', 'Case study updated and live cache refreshed.');
    }

    public function storeGalleryImages(Request $request, CaseStudy $caseStudy): RedirectResponse
    {
        Gate::authorize('update', $caseStudy);

        $request->validate([
            'images' => ['required', 'array', 'min:1', 'max:10'],
            'images.*' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'mimetypes:image/jpeg,image/png,image/webp', 'max:4096'],
        ]);

        $uploaded = $request->file('images', []);

        DB::transaction(function () use ($caseStudy, $uploaded) {
            $nextOrder = ((int) $caseStudy->images()->max('sort_order')) + 1;
            foreach ($uploaded as $file) {
                $path = ImageOptimizer::storeOptimized($file, 'uploads/work/gallery');
                $caseStudy->images()->create([
                    'image_path' => $path,
                    'alt_text' => $caseStudy->title.' — Project Visual '.$nextOrder,
                    'sort_order' => $nextOrder,
                ]);
                $nextOrder++;
            }

            AuditLog::record('case_study.gallery_uploaded', $caseStudy, [
                'added' => count($uploaded),
            ]);
        });

        PublicContentCache::clear();

        return back()->with('success', count($uploaded).' gallery image(s) added.');
    }

    public function reorderGalleryImages(Request $request, CaseStudy $caseStudy): RedirectResponse
    {
        Gate::authorize('update', $caseStudy);

        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['required', 'integer'],
            'items.*.sort_order' => ['required', 'integer', 'min:0'],
            'items.*.alt_text' => ['nullable', 'string', 'max:200'],
            'items.*.caption' => ['nullable', 'string', 'max:255'],
        ]);

        $validIds = $caseStudy->images()->pluck('id')->all();

        DB::transaction(function () use ($caseStudy, $validated, $validIds) {
            foreach ($validated['items'] as $item) {
                if (! in_array((int) $item['id'], $validIds, true)) {
                    continue;
                }

                CaseStudyImage::where('id', $item['id'])
                    ->where('case_study_id', $caseStudy->id)
                    ->update([
                        'sort_order' => (int) $item['sort_order'],
                        'alt_text' => trim((string) ($item['alt_text'] ?? '')),
                        'caption' => trim((string) ($item['caption'] ?? '')) ?: null,
                    ]);
            }

            AuditLog::record('case_study.gallery_reordered', $caseStudy, [
                'count' => count($validated['items']),
            ]);
        });

        PublicContentCache::clear();

        return back()->with('success', 'Gallery image order and descriptions saved.');
    }

    public function destroyGalleryImage(CaseStudy $caseStudy, CaseStudyImage $image): RedirectResponse
    {
        Gate::authorize('update', $caseStudy);
        abort_unless($image->case_study_id === $caseStudy->id, 404);

        $pathToDelete = null;
        if (preg_match('#^/storage/uploads/work/gallery/[A-Za-z0-9_-]+\.webp$#', (string) $image->image_path)) {
            $pathToDelete = Str::after($image->image_path, '/storage/');
        }

        DB::transaction(function () use ($caseStudy, $image) {
            $imageId = $image->id;
            $image->delete();
            AuditLog::record('case_study.gallery_image_deleted', $caseStudy, [
                'image_id' => $imageId,
            ]);
        });

        if ($pathToDelete) {
            Storage::disk('public')->delete($pathToDelete);
        }

        PublicContentCache::clear();

        return back()->with('success', 'Gallery image removed.');
    }

    public function destroy(CaseStudy $caseStudy): RedirectResponse
    {
        Gate::authorize('delete', $caseStudy);
        $title = $caseStudy->title;

        DB::transaction(function () use ($caseStudy, $title) {
            $caseStudy->delete();
            AuditLog::record('case_study.deleted', $caseStudy, ['title' => $title]);
        });

        PublicContentCache::clear();

        return back()->with('success', 'Case study moved to archive.');
    }

    public function restore(int $id): RedirectResponse
    {
        Gate::authorize('restore', CaseStudy::class);
        $caseStudy = CaseStudy::onlyTrashed()->findOrFail($id);

        DB::transaction(function () use ($caseStudy) {
            $caseStudy->restore();
            AuditLog::record('case_study.restored', $caseStudy, ['title' => $caseStudy->title]);
        });

        PublicContentCache::clear();

        return back()->with('success', "Case study \"{$caseStudy->title}\" restored.");
    }

    private function validateCaseStudy(Request $request, ?int $ignoreId = null): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:180', Rule::unique('case_studies', 'slug')->ignore($ignoreId)],
            'client_sector' => ['required', 'string', 'max:180'],
            'client_name' => ['nullable', 'string', 'max:160'],
            'client_website' => ['nullable', 'url:http,https', 'max:255'],
            'category' => ['required', Rule::in(['consultancy', 'video', 'graphics', 'development', 'marketing'])],
            'disciplines' => ['required', 'array', 'min:1'],
            'disciplines.*' => ['string', 'max:80'],
            'technologies' => ['nullable', 'array', 'max:20'],
            'technologies.*' => ['string', 'max:60'],
            'summary' => ['required', 'string', 'max:600'],
            'challenge' => ['required', 'string', 'max:3000'],
            'diagnosis' => ['required', 'string', 'max:3000'],
            'execution' => ['required', 'string', 'max:3000'],
            'results' => ['nullable', 'string', 'max:3000'],
            'metrics' => ['nullable', 'array', 'max:6'],
            'metrics.*.label' => ['nullable', 'string', 'max:80'],
            'metrics.*.value' => ['nullable', 'string', 'max:60'],
            'thumbnail_path' => ['nullable', 'string', 'max:255'],
            'thumbnail' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'mimetypes:image/jpeg,image/png,image/webp', 'max:4096'],
            'gallery_uploads' => ['nullable', 'array', 'max:10'],
            'gallery_uploads.*' => ['file', 'mimes:jpg,jpeg,png,webp', 'mimetypes:image/jpeg,image/png,image/webp', 'max:4096'],
            'video_url' => ['nullable', 'url:http,https', 'max:255'],
            'seo_title' => ['nullable', 'string', 'max:180'],
            'seo_description' => ['nullable', 'string', 'max:320'],
            'is_featured' => ['boolean'],
            'is_published' => ['boolean'],
            'sort_order' => ['integer', 'min:0'],
        ]);
    }

    private function cleanMetrics(array $metrics): array
    {
        return collect($metrics)
            ->map(fn ($row) => [
                'label' => trim((string) ($row['label'] ?? '')),
                'value' => trim((string) ($row['value'] ?? '')),
            ])
            ->filter(fn ($row) => $row['label'] !== '' && $row['value'] !== '')
            ->values()
            ->all();
    }

    private function cleanStringList(array $items): array
    {
        return collect($items)
            ->map(fn ($item) => trim((string) $item))
            ->filter(fn ($item) => $item !== '')
            ->unique()
            ->values()
            ->all();
    }

    private function uniqueSlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'case-study';
        $slug = $base;
        $counter = 2;

        while (CaseStudy::withTrashed()
            ->where('slug', $slug)
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->exists()) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
