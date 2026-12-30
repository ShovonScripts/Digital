<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Service;
use App\Services\ImageOptimizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ServiceController extends Controller
{
    public const ALLOWED_STATIC_IMAGES = [
        '/images/ndc/work-digital-platform.webp',
        '/images/ndc/pillar-video.webp',
        '/images/ndc/pillar-design.webp',
        '/images/ndc/pillar-engineering.webp',
        '/images/ndc/hero-boardroom.webp',
        '/images/ndc/work-brand-system.webp',
        '/images/ndc/work-cinema-set.webp',
    ];

    public function index(): Response
    {
        return Inertia::render('Admin/Services', [
            'services' => Service::orderBy('sort_order')->orderBy('id')->get(),
            'staticImages' => self::ALLOWED_STATIC_IMAGES,
        ])->withViewData([
            'seo' => ['title' => 'Capabilities | NDC Admin'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateService($request);
        $validated['slug'] = $this->uniqueSlug(($validated['slug'] ?? '') ?: $validated['title']);

        $newUpload = null;
        try {
            if ($request->hasFile('image')) {
                $validated['image_path'] = ImageOptimizer::storeOptimized(
                    $request->file('image'),
                    'uploads/services',
                    deferVariants: false,
                    errorKey: 'image'
                );
                $newUpload = Str::after($validated['image_path'], '/storage/');
            } elseif (! empty($validated['image_path']) && in_array($validated['image_path'], self::ALLOWED_STATIC_IMAGES, true)) {
                // Keep validated static asset path
            } else {
                $validated['image_path'] = '/images/ndc/work-digital-platform.webp';
            }

            unset($validated['image']);

            $service = DB::transaction(function () use ($validated) {
                $created = Service::create($validated);
                AuditLog::record('service.created', $created, ['title' => $created->title]);

                return $created;
            });
        } catch (\Throwable $e) {
            if ($newUpload) {
                ImageOptimizer::deleteWithVariants($newUpload);
            }
            throw $e;
        }

        return back()->with('success', "Capability \"{$service->title}\" created.");
    }

    public function update(Request $request, Service $service): RedirectResponse
    {
        $validated = $this->validateService($request, $service->id);

        if (array_key_exists('slug', $validated) && filled($validated['slug'])) {
            $validated['slug'] = $this->uniqueSlug($validated['slug'], $service->id);
        } else {
            unset($validated['slug']);
        }

        $newUpload = null;
        $oldUploadToDelete = null;

        try {
            if ($request->hasFile('image')) {
                $newPath = ImageOptimizer::storeOptimized(
                    $request->file('image'),
                    'uploads/services',
                    deferVariants: false,
                    errorKey: 'image'
                );
                $newUpload = Str::after($newPath, '/storage/');
                if ($service->image_path && preg_match('#^/storage/uploads/services/[A-Za-z0-9_-]+\.webp$#', $service->image_path)) {
                    $oldUploadToDelete = Str::after($service->image_path, '/storage/');
                }
                $validated['image_path'] = $newPath;
            } elseif (! empty($validated['image_path']) && in_array($validated['image_path'], self::ALLOWED_STATIC_IMAGES, true)) {
                if ($service->image_path && preg_match('#^/storage/uploads/services/[A-Za-z0-9_-]+\.webp$#', $service->image_path)) {
                    $oldUploadToDelete = Str::after($service->image_path, '/storage/');
                }
            } else {
                $validated['image_path'] = $service->image_path;
            }

            unset($validated['image']);

            DB::transaction(function () use ($service, $validated) {
                $service->update($validated);
                AuditLog::record('service.updated', $service, ['title' => $service->title]);
            });
        } catch (\Throwable $e) {
            if ($newUpload) {
                ImageOptimizer::deleteWithVariants($newUpload);
            }
            throw $e;
        }

        if ($oldUploadToDelete) {
            ImageOptimizer::deleteWithVariants($oldUploadToDelete);
        }

        return back()->with('success', "Capability \"{$service->title}\" updated.");
    }

    public function destroy(Service $service): RedirectResponse
    {
        $title = $service->title;
        $oldUploadToDelete = null;
        if ($service->image_path && preg_match('#^/storage/uploads/services/[A-Za-z0-9_-]+\.webp$#', $service->image_path)) {
            $oldUploadToDelete = Str::after($service->image_path, '/storage/');
        }

        DB::transaction(function () use ($service, $title) {
            $service->delete();
            AuditLog::record('service.deleted', null, ['title' => $title]);
        });

        if ($oldUploadToDelete) {
            ImageOptimizer::deleteWithVariants($oldUploadToDelete);
        }

        return back()->with('success', "Capability \"{$title}\" deleted.");
    }

    private function validateService(Request $request, ?int $ignoreId = null): array
    {
        return $request->validate([
            'slug' => ['nullable', 'string', 'max:120', Rule::unique('services', 'slug')->ignore($ignoreId)],
            'pillar_number' => [$ignoreId ? 'sometimes' : 'required', 'string', 'max:12'],
            'title' => ['required', 'string', 'max:140'],
            'short_label' => ['nullable', 'string', 'max:60'],
            'tagline' => ['required', 'string', 'max:220'],
            'summary' => ['required', 'string', 'max:500'],
            'description' => ['required', 'string', 'max:2500'],
            'deliverables' => ['required', 'array', 'min:1'],
            'deliverables.*' => ['string', 'max:180'],
            'outcomes' => ['required', 'array', 'min:1'],
            'outcomes.*' => ['string', 'max:180'],
            'image_path' => ['nullable', 'string', 'max:255'],
            'image' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'mimetypes:image/jpeg,image/png,image/webp', 'max:4096'],
            'sort_order' => [$ignoreId ? 'sometimes' : 'required', 'integer', 'min:0', 'max:999'],
            'is_active' => ['boolean'],
        ]);
    }

    private function uniqueSlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'capability';
        $taken = Service::query()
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
