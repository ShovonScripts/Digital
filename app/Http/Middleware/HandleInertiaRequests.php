<?php

namespace App\Http\Middleware;

use App\Models\SiteSetting;
use App\Services\PublicContentCache;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user() ? [
                    'id' => $request->user()->id,
                    'name' => $request->user()->name,
                    'email' => $request->user()->email,
                    'role' => $request->user()->role,
                ] : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'reference_code' => fn () => $request->session()->get('reference_code'),
            ],
            'site' => fn () => SiteSetting::getAllCached(),
            'hasPublishedInsights' => fn () => count(PublicContentCache::latestPosts(1)) > 0,
            'turnstileSiteKey' => fn () => (filled(config('services.turnstile.site_key')) && filled(config('services.turnstile.secret_key')))
                ? (string) config('services.turnstile.site_key')
                : null,
        ];
    }
}
