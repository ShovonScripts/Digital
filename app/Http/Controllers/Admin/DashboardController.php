<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CaseStudy;
use App\Models\ConsultationRequest;
use App\Models\Faq;
use App\Models\Service;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $metrics = [
            'total_leads' => ConsultationRequest::count(),
            'new_leads' => ConsultationRequest::where('status', 'new')->count(),
            'qualified_leads' => ConsultationRequest::whereIn('status', ['qualified', 'proposal_sent'])->count(),
            'published_work' => CaseStudy::where('is_published', true)->count(),
            'active_services' => Service::where('is_active', true)->count(),
            'published_faqs' => Faq::where('is_published', true)->count(),
        ];

        $recentLeads = ConsultationRequest::query()
            ->latest()
            ->take(8)
            ->get();

        return Inertia::render('Admin/Dashboard', [
            'metrics' => $metrics,
            'recentLeads' => $recentLeads,
            'statuses' => ConsultationRequest::STATUSES,
        ])->withViewData([
            'seo' => ['title' => 'Dashboard | NDC Admin'],
        ]);
    }
}
