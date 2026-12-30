<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\CaseStudy;
use App\Models\CaseStudyImage;
use App\Services\ImageOptimizer;
use App\Services\PublicContentCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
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

        $caseStudies = $query->get();

        return Inertia::render('Admin/CaseStudies', [
            'caseStudies' => $caseStudies,
            'trashedCount' => $showTrashed ? $caseStudies->count() : CaseStudy::onlyTrashed()->count(),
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
            $data['thumbnail_path'] = ImageOptimizer::storeOptimized($request->file('thumbnail'), 'uploads/work', deferVariants: true);
        } elseif (! empty($data['thumbnail_path']) && in_array($data['thumbnail_path'], self::ALLOWED_STATIC_THUMBNAILS, true)) {
            // Validated against strict static allowlist
        } else {
            $data['thumbnail_path'] = '/images/ndc/work-brand-system.webp';
        }

        $galleryFiles = $request->file('gallery_uploads', []);
        unset($data['thumbnail'], $data['gallery_uploads']);

        $created = DB::transaction(function () use ($data, $galleryFiles) {
            $model = CaseStudy::create($data);
            $this->insertGalleryImages($model, $galleryFiles, 1);

            AuditLog::record('case_study.created', $model, [
                'title' => $model->title,
                'gallery_count' => count($galleryFiles),
            ]);

            return $model;
        });

        return back()->with('success', "Case study \"{$created->title}\" created and live cache refreshed.");
    }

    public function update(Request $request, CaseStudy $caseStudy): RedirectResponse|JsonResponse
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
            $newPath = ImageOptimizer::storeOptimized($request->file('thumbnail'), 'uploads/work', deferVariants: true);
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
                $this->insertGalleryImages($caseStudy, $galleryFiles, $nextOrder);
            }

            AuditLog::record('case_study.updated', $caseStudy, ['title' => $caseStudy->title]);
        });

        if ($oldUploadToDelete) {
            ImageOptimizer::deleteWithVariants($oldUploadToDelete);
        }

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Case study updated and live cache refreshed.',
                'caseStudy' => $caseStudy->fresh('images'),
            ]);
        }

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
            $this->insertGalleryImages($caseStudy, $uploaded, $nextOrder);

            AuditLog::record('case_study.gallery_uploaded', $caseStudy, [
                'added' => count($uploaded),
            ]);
        });

        PublicContentCache::forgetCaseStudies();

        return back()->with('success', count($uploaded).' gallery image(s) saved. Responsive sizes are processing in the background.');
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

        $itemIds = collect($validated['items'])->pluck('id')->map(fn ($id) => (int) $id)->unique()->all();
        $existing = $caseStudy->images()
            ->whereIn('id', $itemIds)
            ->get(['id', 'case_study_id', 'image_path'])
            ->keyBy('id');

        $now = now();
        $rowsToUpdate = [];
        foreach ($validated['items'] as $item) {
            $model = $existing->get((int) $item['id']);
            if (! $model) {
                continue;
            }

            $rowsToUpdate[] = [
                'id' => $model->id,
                'case_study_id' => $model->case_study_id,
                'image_path' => $model->image_path,
                'sort_order' => (int) $item['sort_order'],
                'alt_text' => trim((string) ($item['alt_text'] ?? '')),
                'caption' => trim((string) ($item['caption'] ?? '')) ?: null,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        DB::transaction(function () use ($caseStudy, $validated, $rowsToUpdate) {
            if ($rowsToUpdate !== []) {
                CaseStudyImage::upsert($rowsToUpdate, ['id'], ['sort_order', 'alt_text', 'caption', 'updated_at']);
            }

            AuditLog::record('case_study.gallery_reordered', $caseStudy, [
                'count' => count($validated['items']),
            ]);
        });

        PublicContentCache::forgetCaseStudies();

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
            ImageOptimizer::deleteWithVariants($pathToDelete);
        }

        return back()->with('success', 'Gallery image removed.');
    }

    public function destroy(Request $request, CaseStudy $caseStudy): RedirectResponse|JsonResponse
    {
        Gate::authorize('delete', $caseStudy);
        $title = $caseStudy->title;

        DB::transaction(function () use ($caseStudy, $title) {
            $caseStudy->delete();
            AuditLog::record('case_study.deleted', $caseStudy, ['title' => $title]);
        });

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Case study moved to archive.',
                'id' => $caseStudy->id,
            ]);
        }

        return back()->with('success', 'Case study moved to archive.');
    }

    public function restore(Request $request, int $id): RedirectResponse|JsonResponse
    {
        Gate::authorize('restore', CaseStudy::class);
        $caseStudy = CaseStudy::onlyTrashed()->with('images')->findOrFail($id);

        DB::transaction(function () use ($caseStudy) {
            $caseStudy->restore();
            AuditLog::record('case_study.restored', $caseStudy, ['title' => $caseStudy->title]);
        });

        $message = "Case study \"{$caseStudy->title}\" restored.";

        if ($request->expectsJson()) {
            return response()->json([
                'message' => $message,
                'caseStudy' => $caseStudy,
            ]);
        }

        return back()->with('success', $message);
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

    private function insertGalleryImages(CaseStudy $caseStudy, array $files, int $startOrder): void
    {
        if ($files === []) {
            return;
        }

        $now = now();
        $rows = [];
        $order = $startOrder;

        foreach ($files as $file) {
            $rows[] = [
                'case_study_id' => $caseStudy->id,
                'image_path' => ImageOptimizer::storeOptimized($file, 'uploads/work/gallery', deferVariants: true),
                'alt_text' => $caseStudy->title.' — Project Visual '.$order,
                'caption' => null,
                'sort_order' => $order,
                'created_at' => $now,
                'updated_at' => $now,
            ];
            $order++;
        }

        CaseStudyImage::insert($rows);
    }

    private function uniqueSlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'case-study';
        $taken = CaseStudy::withTrashed()
            ->where(function ($q) use ($base) {
                $q->where('slug', $base)->orWhere('slug', 'like', $base.'-%');
            })
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->pluck('slug')
            ->flip();

        $slug = $base;
        $counter = 2;

        while ($taken->has($slug)) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
