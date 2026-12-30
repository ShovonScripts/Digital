<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Service;
use App\Services\PublicContentCache;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ServiceController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Services', [
            'services' => Service::orderBy('sort_order')->get(),
        ])->withViewData([
            'seo' => ['title' => 'Capabilities | NDC Admin'],
        ]);
    }

    public function update(Request $request, Service $service): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:140'],
            'tagline' => ['required', 'string', 'max:220'],
            'summary' => ['required', 'string', 'max:500'],
            'description' => ['required', 'string', 'max:2500'],
            'deliverables' => ['required', 'array', 'min:1'],
            'deliverables.*' => ['string', 'max:180'],
            'outcomes' => ['required', 'array', 'min:1'],
            'outcomes.*' => ['string', 'max:180'],
            'is_active' => ['boolean'],
        ]);

        $service->update($validated);
        AuditLog::record('service.updated', $service, ['title' => $service->title]);
        PublicContentCache::clear();

        return back()->with('success', "Capability \"{$service->title}\" updated.");
    }
}
