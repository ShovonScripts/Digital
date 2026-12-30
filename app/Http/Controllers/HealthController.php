<?php

namespace App\Http\Controllers;

use App\Services\SystemHealthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HealthController extends Controller
{
    public function live(Request $request, SystemHealthService $health): JsonResponse
    {
        $requestId = $request->attributes->get('request_id');

        return response()
            ->json($health->liveness(is_string($requestId) ? $requestId : null), 200)
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate');
    }

    public function ready(Request $request, SystemHealthService $health): JsonResponse
    {
        $requestId = $request->attributes->get('request_id');
        $payload = $health->readiness(is_string($requestId) ? $requestId : null);
        $status = $payload['status'] === 'ok' ? 200 : 503;

        return response()
            ->json($payload, $status)
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate');
    }

    public function diagnostics(Request $request, SystemHealthService $health): JsonResponse
    {
        $requestId = $request->attributes->get('request_id');

        return response()
            ->json($health->diagnostics(is_string($requestId) ? $requestId : null), 200)
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate');
    }

    public function page(Request $request, SystemHealthService $health): Response
    {
        $requestId = $request->attributes->get('request_id');

        return Inertia::render('Admin/SystemHealth', [
            'report' => $health->diagnostics(is_string($requestId) ? $requestId : null),
        ])->withViewData([
            'seo' => ['title' => 'System Health | NDC Admin'],
        ]);
    }
}
