<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Faq;
use App\Services\PublicContentCache;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FaqController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Faqs', [
            'faqs' => Faq::orderBy('sort_order')->latest()->get(),
        ])->withViewData([
            'seo' => ['title' => 'FAQs | NDC Admin'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'category' => ['required', 'string', 'max:80'],
            'question' => ['required', 'string', 'max:255'],
            'answer' => ['required', 'string', 'max:2500'],
            'sort_order' => ['integer', 'min:0'],
            'is_published' => ['boolean'],
        ]);

        Faq::create($validated);
        PublicContentCache::clear();

        return back()->with('success', 'FAQ added.');
    }

    public function update(Request $request, Faq $faq): RedirectResponse
    {
        $validated = $request->validate([
            'category' => ['required', 'string', 'max:80'],
            'question' => ['required', 'string', 'max:255'],
            'answer' => ['required', 'string', 'max:2500'],
            'sort_order' => ['integer', 'min:0'],
            'is_published' => ['boolean'],
        ]);

        $faq->update($validated);
        PublicContentCache::clear();

        return back()->with('success', 'FAQ updated.');
    }

    public function destroy(Faq $faq): RedirectResponse
    {
        $faq->delete();
        PublicContentCache::clear();

        return back()->with('success', 'FAQ deleted.');
    }
}
