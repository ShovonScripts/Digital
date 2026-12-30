<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CaseStudy;
use App\Services\PublicContentCache;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CaseStudyController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/CaseStudies', [
            'caseStudies' => CaseStudy::orderBy('sort_order')->latest()->get(),
        ])->withViewData([
            'seo' => ['title' => 'Work & Case Studies | NDC Admin'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateCaseStudy($request);
        $data['slug'] = $this->uniqueSlug(($data['slug'] ?? '') ?: $data['title']);
        $data['metrics'] = $data['metrics'] ?? [];

        if ($request->hasFile('thumbnail')) {
            $path = $request->file('thumbnail')->store('uploads/work', 'public');
            $data['thumbnail_path'] = '/storage/'.$path;
        } elseif (empty($data['thumbnail_path'])) {
            $data['thumbnail_path'] = '/images/ndc/hero-boardroom.jpg';
        }

        unset($data['thumbnail']);
        CaseStudy::create($data);
        PublicContentCache::clear();

        return back()->with('success', 'Case study created and live cache refreshed.');
    }

    public function update(Request $request, CaseStudy $caseStudy): RedirectResponse
    {
        $data = $this->validateCaseStudy($request, $caseStudy->id);
        $data['slug'] = $this->uniqueSlug(($data['slug'] ?? '') ?: $data['title'], $caseStudy->id);
        $data['metrics'] = $data['metrics'] ?? $caseStudy->metrics ?? [];

        if ($request->hasFile('thumbnail')) {
            if ($caseStudy->thumbnail_path && Str::startsWith($caseStudy->thumbnail_path, '/storage/uploads/work/')) {
                Storage::disk('public')->delete(Str::after($caseStudy->thumbnail_path, '/storage/'));
            }
            $path = $request->file('thumbnail')->store('uploads/work', 'public');
            $data['thumbnail_path'] = '/storage/'.$path;
        } elseif (empty($data['thumbnail_path'])) {
            $data['thumbnail_path'] = $caseStudy->thumbnail_path;
        }

        unset($data['thumbnail']);
        $caseStudy->update($data);
        PublicContentCache::clear();

        return back()->with('success', 'Case study updated and live cache refreshed.');
    }

    public function destroy(CaseStudy $caseStudy): RedirectResponse
    {
        if ($caseStudy->thumbnail_path && Str::startsWith($caseStudy->thumbnail_path, '/storage/uploads/work/')) {
            Storage::disk('public')->delete(Str::after($caseStudy->thumbnail_path, '/storage/'));
        }

        $caseStudy->delete();
        PublicContentCache::clear();

        return back()->with('success', 'Case study removed.');
    }

    private function validateCaseStudy(Request $request, ?int $ignoreId = null): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:180', Rule::unique('case_studies', 'slug')->ignore($ignoreId)],
            'client_sector' => ['required', 'string', 'max:180'],
            'category' => ['required', Rule::in(['consultancy', 'video', 'graphics', 'development', 'marketing'])],
            'disciplines' => ['required', 'array', 'min:1'],
            'disciplines.*' => ['string', 'max:80'],
            'summary' => ['required', 'string', 'max:600'],
            'challenge' => ['required', 'string', 'max:3000'],
            'diagnosis' => ['required', 'string', 'max:3000'],
            'execution' => ['required', 'string', 'max:3000'],
            'metrics' => ['nullable', 'array'],
            'metrics.*.label' => ['required_with:metrics', 'string', 'max:80'],
            'metrics.*.value' => ['required_with:metrics', 'string', 'max:60'],
            'thumbnail_path' => ['nullable', 'string', 'max:255'],
            'thumbnail' => ['nullable', 'image', 'max:4096'],
            'video_url' => ['nullable', 'string', 'max:255'],
            'is_featured' => ['boolean'],
            'is_published' => ['boolean'],
            'sort_order' => ['integer', 'min:0'],
        ]);
    }

    private function uniqueSlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'case-study';
        $slug = $base;
        $counter = 2;

        while (CaseStudy::where('slug', $slug)
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->exists()) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
