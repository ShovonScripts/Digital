<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Testimonial;
use App\Services\ImageOptimizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TestimonialController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Testimonial::class);

        $showTrashed = $request->boolean('trashed');
        $query = $showTrashed
            ? Testimonial::onlyTrashed()->latest('deleted_at')
            : Testimonial::orderBy('sort_order')->latest();

        $testimonials = $query->get();

        return Inertia::render('Admin/Testimonials', [
            'testimonials' => $testimonials,
            'trashedCount' => $showTrashed ? $testimonials->count() : Testimonial::onlyTrashed()->count(),
            'showTrashed' => $showTrashed,
        ])->withViewData([
            'seo' => ['title' => 'Testimonials | NDC Admin'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', Testimonial::class);

        $data = $this->validateTestimonial($request);

        $newAvatarRelPath = null;
        if ($request->hasFile('avatar')) {
            $data['avatar_path'] = ImageOptimizer::storeOptimized($request->file('avatar'), 'uploads/testimonials', 480, 84, deferVariants: false, errorKey: 'avatar');
            $newAvatarRelPath = Str::after($data['avatar_path'], '/storage/');
        }

        unset($data['avatar']);

        try {
            $created = DB::transaction(function () use ($data) {
                $model = Testimonial::create($data);
                AuditLog::record('testimonial.created', $model, [
                    'client_name' => $model->client_name,
                    'status' => $model->status,
                    'is_verified' => $model->is_verified,
                ]);

                return $model;
            });
        } catch (\Throwable $e) {
            if ($newAvatarRelPath) {
                ImageOptimizer::deleteWithVariants($newAvatarRelPath);
            }
            throw $e;
        }

        return back()->with('success', "Testimonial from {$created->client_name} saved.");
    }

    public function update(Request $request, Testimonial $testimonial): RedirectResponse|JsonResponse
    {
        Gate::authorize('update', $testimonial);

        $data = $this->validateTestimonial($request);
        $oldAvatar = null;
        $newAvatarRelPath = null;

        if ($request->hasFile('avatar')) {
            $newPath = ImageOptimizer::storeOptimized($request->file('avatar'), 'uploads/testimonials', 480, 84, deferVariants: false, errorKey: 'avatar');
            $newAvatarRelPath = Str::after($newPath, '/storage/');
            if ($testimonial->avatar_path && preg_match('#^/storage/uploads/testimonials/[A-Za-z0-9_-]+\.webp$#', $testimonial->avatar_path)) {
                $oldAvatar = Str::after($testimonial->avatar_path, '/storage/');
            }
            $data['avatar_path'] = $newPath;
        }

        unset($data['avatar']);

        try {
            DB::transaction(function () use ($testimonial, $data) {
                $testimonial->update($data);
                AuditLog::record('testimonial.updated', $testimonial, [
                    'client_name' => $testimonial->client_name,
                    'status' => $testimonial->status,
                    'is_verified' => $testimonial->is_verified,
                ]);
            });
        } catch (\Throwable $e) {
            if ($newAvatarRelPath) {
                ImageOptimizer::deleteWithVariants($newAvatarRelPath);
            }
            throw $e;
        }

        if ($oldAvatar) {
            ImageOptimizer::deleteWithVariants($oldAvatar);
        }

        $message = "Testimonial from {$testimonial->client_name} updated.";

        if ($request->expectsJson()) {
            return response()->json([
                'message' => $message,
                'testimonial' => $testimonial->fresh(),
            ]);
        }

        return back()->with('success', $message);
    }

    public function destroy(Request $request, Testimonial $testimonial): RedirectResponse|JsonResponse
    {
        Gate::authorize('delete', $testimonial);

        DB::transaction(function () use ($testimonial) {
            $name = $testimonial->client_name;
            $testimonial->delete();
            AuditLog::record('testimonial.deleted', $testimonial, ['client_name' => $name]);
        });

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Testimonial moved to archive.',
                'id' => $testimonial->id,
            ]);
        }

        return back()->with('success', 'Testimonial moved to archive.');
    }

    public function restore(Request $request, int $id): RedirectResponse|JsonResponse
    {
        Gate::authorize('restore', Testimonial::class);
        $testimonial = Testimonial::onlyTrashed()->findOrFail($id);

        DB::transaction(function () use ($testimonial) {
            $testimonial->restore();
            AuditLog::record('testimonial.restored', $testimonial, ['client_name' => $testimonial->client_name]);
        });

        $message = "Testimonial from {$testimonial->client_name} restored.";

        if ($request->expectsJson()) {
            return response()->json([
                'message' => $message,
                'testimonial' => $testimonial->fresh(),
            ]);
        }

        return back()->with('success', $message);
    }

    private function validateTestimonial(Request $request): array
    {
        return $request->validate([
            'client_name' => ['required', 'string', 'max:120'],
            'client_designation' => ['required', 'string', 'max:140'],
            'company_name' => ['required', 'string', 'max:150'],
            'content' => ['required', 'string', 'min:15', 'max:1500'],
            'rating' => ['nullable', 'integer', 'min:1', 'max:5'],
            'is_verified' => ['boolean'],
            'is_featured' => ['boolean'],
            'status' => ['required', Rule::in([Testimonial::STATUS_DRAFT, Testimonial::STATUS_PUBLISHED])],
            'sort_order' => ['integer', 'min:0'],
            'avatar' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'mimetypes:image/jpeg,image/png,image/webp', 'max:2048'],
        ]);
    }
}
