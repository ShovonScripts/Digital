<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Inertia\Inertia;
use Inertia\Response;

class ActivityController extends Controller
{
    public function index(): Response
    {
        $logs = AuditLog::query()
            ->select(['id', 'user_id', 'action', 'auditable_type', 'auditable_id', 'ip_address', 'created_at'])
            ->with('user:id,name,email,role')
            ->latest('created_at')
            ->paginate(30);

        return Inertia::render('Admin/Activity', [
            'logs' => $logs,
        ])->withViewData([
            'seo' => ['title' => 'Audit Activity | NDC Admin'],
        ]);
    }
}
