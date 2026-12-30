<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\SiteSetting;
use App\Services\PublicContentCache;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Settings', [
            'settings' => SiteSetting::getAllCached(),
        ])->withViewData([
            'seo' => ['title' => 'Site Settings | NDC Admin'],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $allowedKeys = array_keys(SiteSetting::defaults());

        $validated = $request->validate([
            'settings' => ['required', 'array'],
            'settings.company_name' => ['required', 'string', 'max:180'],
            'settings.short_name' => ['required', 'string', 'max:120'],
            'settings.company_number' => ['required', 'string', 'max:40'],
            'settings.registration_jurisdiction' => ['required', 'string', 'max:120'],
            'settings.office_address' => ['required', 'string', 'max:300'],
            'settings.contact_email' => ['required', 'email', 'max:180'],
            'settings.whatsapp_number' => ['required', 'string', 'max:40'],
            'settings.whatsapp_link' => ['required', 'url:http,https', 'max:255'],
            'settings.business_hours' => ['required', 'string', 'max:160'],
            'settings.youtube_url' => ['nullable', 'url:http,https', 'max:255'],
            'settings.availability_label' => ['required', 'string', 'max:120'],
            'settings.showreel_url' => ['nullable', 'url:http,https', 'max:255'],
        ]);

        DB::transaction(function () use ($allowedKeys, $validated) {
            foreach ($allowedKeys as $key) {
                if (array_key_exists($key, $validated['settings'])) {
                    SiteSetting::updateOrCreate(
                        ['key' => $key],
                        ['value' => (string) ($validated['settings'][$key] ?? ''), 'group' => 'site']
                    );
                }
            }

            AuditLog::record('settings.updated', null, ['keys' => array_keys($validated['settings'])]);
        });

        PublicContentCache::clear();

        return back()->with('success', 'Global site settings updated.');
    }
}
