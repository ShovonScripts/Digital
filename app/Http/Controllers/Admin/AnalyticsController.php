<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CaseStudy;
use App\Models\ConsultationRequest;
use App\Models\PageView;
use App\Models\Service;
use App\Models\SiteSetting;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AnalyticsController extends Controller
{
    public function index(Request $request): Response
    {
        $range = (string) $request->query('range', '30d');
        [$startDate, $endDate, $resolvedRange] = $this->resolveDateRange($request, $range);

        $startTime = $startDate->copy()->startOfDay();
        $endTime = $endDate->copy()->endOfDay();

        // 1. Collected CRM Consultation Metrics (Actual Database Records)
        $leads = ConsultationRequest::query()
            ->whereBetween('created_at', [$startTime, $endTime])
            ->get(['id', 'status', 'lead_source', 'selected_disciplines', 'created_at']);

        $totalConsultations = $leads->count();
        $qualifiedCount = $leads->whereIn('status', ['qualified', 'proposal_sent', 'won'])->count();
        $wonCount = $leads->where('status', 'won')->count();

        $qualificationRate = $totalConsultations > 0
            ? round(($qualifiedCount / $totalConsultations) * 100, 1)
            : null;
        $winRate = $totalConsultations > 0
            ? round(($wonCount / $totalConsultations) * 100, 1)
            : null;

        $statusBreakdown = collect(ConsultationRequest::STATUSES)->map(function ($label, $key) use ($leads, $totalConsultations) {
            $count = $leads->where('status', $key)->count();

            return [
                'key' => $key,
                'label' => $label,
                'count' => $count,
                'share' => $totalConsultations > 0 ? round(($count / $totalConsultations) * 100, 1) : 0,
            ];
        })->values()->all();

        // 2. Lead Sources (Actual First-Touch Attribution Recorded at Intake)
        $leadSources = $leads
            ->groupBy(fn ($lead) => $lead->lead_source ?: 'Direct / Unattributed')
            ->map(fn ($group, $source) => [
                'source' => $source,
                'count' => $group->count(),
                'share' => $totalConsultations > 0 ? round(($group->count() / $totalConsultations) * 100, 1) : 0,
            ])
            ->sortByDesc('count')
            ->values()
            ->take(8)
            ->all();

        // 3. Popular Requested Services / Disciplines
        $serviceMap = Service::query()->pluck('title', 'slug')->all();
        $disciplineCounts = [];
        foreach ($leads as $lead) {
            $selected = is_array($lead->selected_disciplines) ? $lead->selected_disciplines : [];
            foreach ($selected as $item) {
                if (! is_string($item) || trim($item) === '') {
                    continue;
                }
                $label = $serviceMap[$item] ?? $item;
                $disciplineCounts[$label] = ($disciplineCounts[$label] ?? 0) + 1;
            }
        }
        arsort($disciplineCounts);
        $totalDisciplineSelections = array_sum($disciplineCounts);
        $popularServices = collect($disciplineCounts)->map(fn ($count, $label) => [
            'service' => $label,
            'count' => $count,
            'share' => $totalDisciplineSelections > 0 ? round(($count / $totalDisciplineSelections) * 100, 1) : 0,
        ])->values()->take(8)->all();

        // 4. First-Party Collected Website Traffic (Public Non-Bot Views)
        $viewQuery = PageView::query()->whereBetween('created_at', [$startTime, $endTime]);
        $totalPageViews = (clone $viewQuery)->count();
        $estimatedUniqueVisitors = (clone $viewQuery)->distinct('visitor_hash')->count('visitor_hash');
        $auditPageViews = (clone $viewQuery)->where('resource_type', 'audit')->count();

        $estimatedVisitToLeadRate = $auditPageViews > 0
            ? round(($totalConsultations / $auditPageViews) * 100, 1)
            : null;

        // 5. Popular Portfolio Case Studies (Actual Tracked Views)
        $portfolioRows = (clone $viewQuery)
            ->where('resource_type', 'case_study')
            ->whereNotNull('resource_slug')
            ->select('resource_slug', DB::raw('COUNT(*) as views'))
            ->groupBy('resource_slug')
            ->orderByDesc('views')
            ->limit(8)
            ->get();

        $caseTitles = CaseStudy::withTrashed()
            ->whereIn('slug', $portfolioRows->pluck('resource_slug')->all())
            ->pluck('title', 'slug')
            ->all();

        $popularPortfolio = $portfolioRows->map(fn ($row) => [
            'slug' => $row->resource_slug,
            'title' => $caseTitles[$row->resource_slug] ?? $row->resource_slug,
            'views' => (int) $row->views,
        ])->values()->all();

        // 6. Top Public Pages & Traffic Sources
        $topPages = (clone $viewQuery)
            ->select('path', DB::raw('COUNT(*) as views'))
            ->groupBy('path')
            ->orderByDesc('views')
            ->limit(8)
            ->get()
            ->map(fn ($row) => [
                'path' => $row->path,
                'views' => (int) $row->views,
            ])->values()->all();

        $trafficSources = (clone $viewQuery)
            ->select('lead_source', DB::raw('COUNT(*) as views'))
            ->groupBy('lead_source')
            ->orderByDesc('views')
            ->limit(8)
            ->get()
            ->map(fn ($row) => [
                'source' => $row->lead_source ?: 'Direct',
                'views' => (int) $row->views,
                'share' => $totalPageViews > 0 ? round(((int) $row->views / $totalPageViews) * 100, 1) : 0,
            ])->values()->all();

        // 7. Monthly Consultation & Traffic Trends (Cross-DB SQLite + MySQL safe)
        $trendMonths = $resolvedRange === '12m' ? 12 : 6;
        $trendStart = now()->startOfMonth()->subMonths($trendMonths - 1);

        $monthlyLeadRows = ConsultationRequest::query()
            ->where('created_at', '>=', $trendStart)
            ->get(['created_at', 'status']);

        $monthlyViewRows = PageView::query()
            ->where('created_at', '>=', $trendStart)
            ->get(['created_at']);

        $leadsByMonth = [];
        $qualifiedByMonth = [];
        foreach ($monthlyLeadRows as $row) {
            $ym = $row->created_at->format('Y-m');
            $leadsByMonth[$ym] = ($leadsByMonth[$ym] ?? 0) + 1;
            if (in_array($row->status, ['qualified', 'proposal_sent', 'won'], true)) {
                $qualifiedByMonth[$ym] = ($qualifiedByMonth[$ym] ?? 0) + 1;
            }
        }

        $viewsByMonth = [];
        foreach ($monthlyViewRows as $row) {
            if ($row->created_at) {
                $ym = $row->created_at->format('Y-m');
                $viewsByMonth[$ym] = ($viewsByMonth[$ym] ?? 0) + 1;
            }
        }

        $monthlyTrends = [];
        for ($i = 0; $i < $trendMonths; $i++) {
            $month = $trendStart->copy()->addMonths($i);
            $ym = $month->format('Y-m');
            $monthlyTrends[] = [
                'month' => $ym,
                'label' => $month->format('M Y'),
                'consultations' => $leadsByMonth[$ym] ?? 0,
                'qualified' => $qualifiedByMonth[$ym] ?? 0,
                'page_views' => $viewsByMonth[$ym] ?? 0,
            ];
        }

        // 8. External Analytics Status (Never Fabricated)
        $settings = SiteSetting::getAllCached();
        $ga4Id = trim((string) ($settings['ga4_measurement_id'] ?? ''));

        return Inertia::render('Admin/Analytics', [
            'filters' => [
                'range' => $resolvedRange,
                'from' => $startDate->toDateString(),
                'to' => $endDate->toDateString(),
            ],
            'summary' => [
                'total_consultations' => $totalConsultations,
                'qualified_leads' => $qualifiedCount,
                'won_leads' => $wonCount,
                'qualification_rate' => $qualificationRate,
                'win_rate' => $winRate,
                'total_page_views' => $totalPageViews,
                'estimated_unique_visitors' => $estimatedUniqueVisitors,
                'audit_page_views' => $auditPageViews,
                'estimated_visit_to_lead_rate' => $estimatedVisitToLeadRate,
            ],
            'statusBreakdown' => $statusBreakdown,
            'leadSources' => $leadSources,
            'popularServices' => $popularServices,
            'popularPortfolio' => $popularPortfolio,
            'topPages' => $topPages,
            'trafficSources' => $trafficSources,
            'monthlyTrends' => $monthlyTrends,
            'externalAnalytics' => [
                'ga4_configured' => $ga4Id !== '',
                'ga4_measurement_id' => $ga4Id !== '' ? $ga4Id : null,
            ],
        ])->withViewData([
            'seo' => ['title' => 'Website Analytics | NDC Admin'],
        ]);
    }

    /**
     * @return array{0: Carbon, 1: Carbon, 2: string}
     */
    private function resolveDateRange(Request $request, string $range): array
    {
        $today = now()->endOfDay();

        if ($range === 'custom' && $request->filled('from') && $request->filled('to')) {
            try {
                $from = Carbon::parse((string) $request->query('from'))->startOfDay();
                $to = Carbon::parse((string) $request->query('to'))->endOfDay();

                if ($from->gt($to)) {
                    [$from, $to] = [$to->copy()->startOfDay(), $from->copy()->endOfDay()];
                }
                if ($from->diffInDays($to) > 365) {
                    $from = $to->copy()->subDays(365)->startOfDay();
                }

                return [$from, $to, 'custom'];
            } catch (\Throwable) {
                // Fall back to 30d default on malformed custom dates.
            }
        }

        return match ($range) {
            '7d' => [now()->subDays(6)->startOfDay(), $today, '7d'],
            '90d' => [now()->subDays(89)->startOfDay(), $today, '90d'],
            '12m' => [now()->subMonths(12)->startOfDay(), $today, '12m'],
            default => [now()->subDays(29)->startOfDay(), $today, '30d'],
        };
    }
}
