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
        $range = $this->queryStringParam($request, 'range', '30d');
        [$startDate, $endDate, $resolvedRange] = $this->resolveDateRange($request, $range);

        $startTime = $startDate->copy()->startOfDay();
        $endTime = $endDate->copy()->endOfDay();

        // 1. Collected CRM Consultation Metrics (SQL-aggregated — bounded memory)
        $leadBase = ConsultationRequest::query()->whereBetween('created_at', [$startTime, $endTime]);

        $leadStatsRow = (clone $leadBase)
            ->selectRaw("COUNT(*) as total_count, SUM(CASE WHEN status IN ('qualified', 'proposal_sent', 'won') THEN 1 ELSE 0 END) as qualified_count, SUM(CASE WHEN status = 'won' THEN 1 ELSE 0 END) as won_count")
            ->first();

        $totalConsultations = (int) ($leadStatsRow->total_count ?? 0);
        $qualifiedCount = (int) ($leadStatsRow->qualified_count ?? 0);
        $wonCount = (int) ($leadStatsRow->won_count ?? 0);

        $qualificationRate = $totalConsultations > 0
            ? round(($qualifiedCount / $totalConsultations) * 100, 1)
            : null;
        $winRate = $totalConsultations > 0
            ? round(($wonCount / $totalConsultations) * 100, 1)
            : null;

        $statusCounts = (clone $leadBase)
            ->select('status', DB::raw('COUNT(*) as cnt'))
            ->groupBy('status')
            ->pluck('cnt', 'status');

        $statusBreakdown = collect(ConsultationRequest::STATUSES)->map(function ($label, $key) use ($statusCounts, $totalConsultations) {
            $count = (int) ($statusCounts[$key] ?? 0);

            return [
                'key' => $key,
                'label' => $label,
                'count' => $count,
                'share' => $totalConsultations > 0 ? round(($count / $totalConsultations) * 100, 1) : 0,
            ];
        })->values()->all();

        // 2. Lead Sources (SQL-aggregated First-Touch Attribution — MySQL strict ONLY_FULL_GROUP_BY safe)
        $sourceBuckets = [];
        (clone $leadBase)
            ->select('lead_source', DB::raw('COUNT(*) as cnt'))
            ->groupBy('lead_source')
            ->get()
            ->each(function ($row) use (&$sourceBuckets): void {
                $name = trim((string) ($row->lead_source ?? ''));
                $key = $name !== '' ? $name : 'Direct / Unattributed';
                $sourceBuckets[$key] = ($sourceBuckets[$key] ?? 0) + (int) $row->cnt;
            });
        arsort($sourceBuckets);
        $leadSources = collect($sourceBuckets)
            ->take(8)
            ->map(fn ($count, $source) => [
                'source' => $source,
                'count' => $count,
                'share' => $totalConsultations > 0 ? round(($count / $totalConsultations) * 100, 1) : 0,
            ])
            ->values()
            ->all();

        // 3. Popular Requested Services / Disciplines (chunked for bounded memory)
        $serviceMap = Service::query()->pluck('title', 'slug')->all();
        $disciplineCounts = [];
        (clone $leadBase)
            ->select(['id', 'selected_disciplines'])
            ->orderBy('id')
            ->chunkById(500, function ($rows) use ($serviceMap, &$disciplineCounts): void {
                foreach ($rows as $lead) {
                    $selected = is_array($lead->selected_disciplines) ? $lead->selected_disciplines : [];
                    foreach ($selected as $item) {
                        if (! is_string($item) || trim($item) === '') {
                            continue;
                        }
                        $label = $serviceMap[$item] ?? $item;
                        $disciplineCounts[$label] = ($disciplineCounts[$label] ?? 0) + 1;
                    }
                }
            });
        arsort($disciplineCounts);
        $totalDisciplineSelections = array_sum($disciplineCounts);
        $popularServices = collect($disciplineCounts)->map(fn ($count, $label) => [
            'service' => $label,
            'count' => $count,
            'share' => $totalDisciplineSelections > 0 ? round(($count / $totalDisciplineSelections) * 100, 1) : 0,
        ])->values()->take(8)->all();

        // 4. First-Party Collected Website Traffic (Public Non-Bot Views — single SQL pass)
        $viewQuery = PageView::query()->whereBetween('created_at', [$startTime, $endTime]);
        $viewStats = (clone $viewQuery)
            ->selectRaw("COUNT(*) as total_views, COUNT(DISTINCT visitor_hash) as unique_visitors, SUM(CASE WHEN resource_type = 'audit' THEN 1 ELSE 0 END) as audit_views")
            ->first();

        $totalPageViews = (int) ($viewStats->total_views ?? 0);
        $estimatedUniqueVisitors = (int) ($viewStats->unique_visitors ?? 0);
        $auditPageViews = (int) ($viewStats->audit_views ?? 0);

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

        $caseSlugs = $portfolioRows->pluck('resource_slug')->all();
        $caseTitles = $caseSlugs !== []
            ? CaseStudy::withTrashed()
                ->whereIn('slug', $caseSlugs)
                ->pluck('title', 'slug')
                ->all()
            : [];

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

        // 7. Monthly Consultation & Traffic Trends (SQL-aggregated, Cross-DB SQLite + MySQL safe)
        $trendMonths = match ($resolvedRange) {
            '12m' => 12,
            'custom' => max(6, min(12, (int) ceil($startDate->diffInDays($endDate) / 30) + 1)),
            default => 6,
        };
        $trendStart = now()->startOfMonth()->subMonths($trendMonths - 1);

        $ymExpr = match (DB::connection()->getDriverName()) {
            'mysql', 'mariadb' => "DATE_FORMAT(created_at, '%Y-%m')",
            'pgsql' => "TO_CHAR(created_at, 'YYYY-MM')",
            default => 'SUBSTR(created_at, 1, 7)',
        };

        $monthlyLeadAgg = ConsultationRequest::query()
            ->where('created_at', '>=', $trendStart)
            ->selectRaw("{$ymExpr} as ym, COUNT(*) as total_count, SUM(CASE WHEN status IN ('qualified', 'proposal_sent', 'won') THEN 1 ELSE 0 END) as qualified_count")
            ->groupByRaw($ymExpr)
            ->get()
            ->keyBy('ym');

        $monthlyViewAgg = PageView::query()
            ->where('created_at', '>=', $trendStart)
            ->selectRaw("{$ymExpr} as ym, COUNT(*) as view_count")
            ->groupByRaw($ymExpr)
            ->get()
            ->keyBy('ym');

        $monthlyTrends = [];
        for ($i = 0; $i < $trendMonths; $i++) {
            $month = $trendStart->copy()->addMonths($i);
            $ym = $month->format('Y-m');
            $leadRow = $monthlyLeadAgg->get($ym);
            $viewRow = $monthlyViewAgg->get($ym);
            $monthlyTrends[] = [
                'month' => $ym,
                'label' => $month->format('M Y'),
                'consultations' => (int) ($leadRow->total_count ?? 0),
                'qualified' => (int) ($leadRow->qualified_count ?? 0),
                'page_views' => (int) ($viewRow->view_count ?? 0),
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

        $rawFrom = $this->queryStringParam($request, 'from');
        $rawTo = $this->queryStringParam($request, 'to');

        if ($range === 'custom' && $rawFrom !== '' && $rawTo !== '') {
            try {
                $from = Carbon::parse($rawFrom)->startOfDay();
                $to = Carbon::parse($rawTo)->endOfDay();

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
