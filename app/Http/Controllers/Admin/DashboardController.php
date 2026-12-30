<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CaseStudy;
use App\Models\ConsultationRequest;
use App\Models\Faq;
use App\Models\Service;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $canViewLeads = $request->user()->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT);

        $leadStats = null;
        if ($canViewLeads) {
            $leadStats = ConsultationRequest::query()
                ->selectRaw("COUNT(*) as total_leads, SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new_leads, SUM(CASE WHEN status IN ('qualified', 'proposal_sent') THEN 1 ELSE 0 END) as qualified_leads")
                ->first();
        }

        $metrics = [
            'total_leads' => $canViewLeads ? (int) ($leadStats->total_leads ?? 0) : null,
            'new_leads' => $canViewLeads ? (int) ($leadStats->new_leads ?? 0) : null,
            'qualified_leads' => $canViewLeads ? (int) ($leadStats->qualified_leads ?? 0) : null,
            'published_work' => CaseStudy::where('is_published', true)->count(),
            'active_services' => Service::where('is_active', true)->count(),
            'published_faqs' => Faq::where('is_published', true)->count(),
        ];

        $recentLeads = $canViewLeads
            ? ConsultationRequest::query()->latest()->take(8)->get()
            : [];

        return Inertia::render('Admin/Dashboard', [
            'metrics' => $metrics,
            'recentLeads' => $recentLeads,
            'canViewLeads' => $canViewLeads,
            'statuses' => ConsultationRequest::STATUSES,
        ])->withViewData([
            'seo' => ['title' => 'Dashboard | NDC Admin'],
        ]);
    }
}
