<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Testimonial;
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

class TestimonialController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Testimonial::class);

        $showTrashed = $request->boolean('trashed');
        $query = $showTrashed
            ? Testimonial::onlyTrashed()->latest('deleted_at')
            : Testimonial::orderBy('sort_order')->latest();

        return Inertia::render('Admin/Testimonials', [
            'testimonials' => $query->get(),
            'trashedCount' => Testimonial::onlyTrashed()->count(),
            'showTrashed' => $showTrashed,
        ])->withViewData([
            'seo' => ['title' => 'Testimonials | NDC Admin'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', Testimonial::class);

        $data = $this->validateTestimonial($request);

        if ($request->hasFile('avatar')) {
            $data['avatar_path'] = ImageOptimizer::storeOptimized($request->file('avatar'), 'uploads/testimonials', 480, 84);
        }

        unset($data['avatar']);

        $created = DB::transaction(function () use ($data) {
            $model = Testimonial::create($data);
            AuditLog::record('testimonial.created', $model, [
                'client_name' => $model->client_name,
                'status' => $model->status,
                'is_verified' => $model->is_verified,
            ]);

            return $model;
        });

        PublicContentCache::clear();

        return back()->with('success', "Testimonial from {$created->client_name} saved.");
    }

    public function update(Request $request, Testimonial $testimonial): RedirectResponse
    {
        Gate::authorize('update', $testimonial);

        $data = $this->validateTestimonial($request);
        $oldAvatar = null;

        if ($request->hasFile('avatar')) {
            $newPath = ImageOptimizer::storeOptimized($request->file('avatar'), 'uploads/testimonials', 480, 84);
            if ($testimonial->avatar_path && preg_match('#^/storage/uploads/testimonials/[A-Za-z0-9_-]+\.webp$#', $testimonial->avatar_path)) {
                $oldAvatar = Str::after($testimonial->avatar_path, '/storage/');
            }
            $data['avatar_path'] = $newPath;
        }

        unset($data['avatar']);

        DB::transaction(function () use ($testimonial, $data) {
            $testimonial->update($data);
            AuditLog::record('testimonial.updated', $testimonial, [
                'client_name' => $testimonial->client_name,
                'status' => $testimonial->status,
                'is_verified' => $testimonial->is_verified,
            ]);
        });

        if ($oldAvatar) {
            Storage::disk('public')->delete($oldAvatar);
        }

        PublicContentCache::clear();

        return back()->with('success', "Testimonial from {$testimonial->client_name} updated.");
    }

    public function destroy(Testimonial $testimonial): RedirectResponse
    {
        Gate::authorize('delete', $testimonial);

        DB::transaction(function () use ($testimonial) {
            $name = $testimonial->client_name;
            $testimonial->delete();
            AuditLog::record('testimonial.deleted', $testimonial, ['client_name' => $name]);
        });

        PublicContentCache::clear();

        return back()->with('success', 'Testimonial moved to archive.');
    }

    public function restore(int $id): RedirectResponse
    {
        Gate::authorize('restore', Testimonial::class);
        $testimonial = Testimonial::onlyTrashed()->findOrFail($id);

        DB::transaction(function () use ($testimonial) {
            $testimonial->restore();
            AuditLog::record('testimonial.restored', $testimonial, ['client_name' => $testimonial->client_name]);
        });

        PublicContentCache::clear();

        return back()->with('success', "Testimonial from {$testimonial->client_name} restored.");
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
