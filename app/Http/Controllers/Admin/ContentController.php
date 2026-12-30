<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\EngagementModel;
use App\Models\LegalPage;
use App\Models\ProcessStage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ContentController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Content', [
            'legalPages' => LegalPage::orderBy('id')->get(),
            'processStages' => ProcessStage::orderBy('sort_order')->orderBy('id')->get(),
            'engagementModels' => EngagementModel::orderBy('sort_order')->orderBy('id')->get(),
        ])->withViewData([
            'seo' => ['title' => 'Pages, Process & Legal | NDC Admin'],
        ]);
    }

    public function storeLegalPage(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'slug' => ['required', 'string', 'max:40', 'regex:/^[a-z0-9-]+$/', Rule::unique('legal_pages', 'slug')],
            'title' => ['required', 'string', 'max:140'],
            'body_markdown' => ['required', 'string', 'max:50000'],
            'seo_title' => ['nullable', 'string', 'max:180'],
            'seo_description' => ['nullable', 'string', 'max:320'],
        ]);

        $page = DB::transaction(function () use ($validated) {
            $created = LegalPage::create([
                ...$validated,
                'slug' => Str::slug($validated['slug']),
            ]);
            AuditLog::record('legal_page.created', $created, ['slug' => $created->slug]);

            return $created;
        });

        return back()->with('success', "Legal page \"{$page->title}\" created.");
    }

    public function updateLegalPage(Request $request, LegalPage $legalPage): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:140'],
            'body_markdown' => ['required', 'string', 'max:50000'],
            'seo_title' => ['nullable', 'string', 'max:180'],
            'seo_description' => ['nullable', 'string', 'max:320'],
        ]);

        DB::transaction(function () use ($legalPage, $validated) {
            $legalPage->update($validated);
            AuditLog::record('legal_page.updated', $legalPage, ['slug' => $legalPage->slug]);
        });

        return back()->with('success', "Legal page \"{$legalPage->title}\" updated.");
    }

    public function destroyLegalPage(LegalPage $legalPage): RedirectResponse
    {
        if (in_array($legalPage->slug, ['privacy', 'terms', 'sla'], true)) {
            return back()->with('error', 'Core legal pages (privacy, terms, sla) cannot be deleted.');
        }

        $title = $legalPage->title;
        DB::transaction(function () use ($legalPage, $title) {
            $legalPage->delete();
            AuditLog::record('legal_page.deleted', null, ['title' => $title]);
        });

        return back()->with('success', "Legal page \"{$title}\" deleted.");
    }

    public function storeProcessStage(Request $request): RedirectResponse
    {
        $validated = $this->validateProcessStage($request);

        $stage = DB::transaction(function () use ($validated) {
            $created = ProcessStage::create($validated);
            AuditLog::record('process_stage.created', $created, ['title' => $created->title]);

            return $created;
        });

        return back()->with('success', "Process stage \"{$stage->title}\" created.");
    }

    public function updateProcessStage(Request $request, ProcessStage $processStage): RedirectResponse
    {
        $validated = $this->validateProcessStage($request);

        DB::transaction(function () use ($processStage, $validated) {
            $processStage->update($validated);
            AuditLog::record('process_stage.updated', $processStage, ['title' => $processStage->title]);
        });

        return back()->with('success', "Process stage \"{$processStage->title}\" updated.");
    }

    public function destroyProcessStage(ProcessStage $processStage): RedirectResponse
    {
        $title = $processStage->title;
        DB::transaction(function () use ($processStage, $title) {
            $processStage->delete();
            AuditLog::record('process_stage.deleted', null, ['title' => $title]);
        });

        return back()->with('success', "Process stage \"{$title}\" deleted.");
    }

    public function storeEngagementModel(Request $request): RedirectResponse
    {
        $validated = $this->validateEngagementModel($request);

        $model = DB::transaction(function () use ($validated) {
            $created = EngagementModel::create($validated);
            AuditLog::record('engagement_model.created', $created, ['name' => $created->name]);

            return $created;
        });

        return back()->with('success', "Engagement model \"{$model->name}\" created.");
    }

    public function updateEngagementModel(Request $request, EngagementModel $engagementModel): RedirectResponse
    {
        $validated = $this->validateEngagementModel($request);

        DB::transaction(function () use ($engagementModel, $validated) {
            $engagementModel->update($validated);
            AuditLog::record('engagement_model.updated', $engagementModel, ['name' => $engagementModel->name]);
        });

        return back()->with('success', "Engagement model \"{$engagementModel->name}\" updated.");
    }

    public function destroyEngagementModel(EngagementModel $engagementModel): RedirectResponse
    {
        $name = $engagementModel->name;
        DB::transaction(function () use ($engagementModel, $name) {
            $engagementModel->delete();
            AuditLog::record('engagement_model.deleted', null, ['name' => $name]);
        });

        return back()->with('success', "Engagement model \"{$name}\" deleted.");
    }

    private function validateProcessStage(Request $request): array
    {
        return $request->validate([
            'step_number' => ['required', 'string', 'max:12'],
            'title' => ['required', 'string', 'max:120'],
            'duration_label' => ['required', 'string', 'max:60'],
            'window_label' => ['required', 'string', 'max:60'],
            'home_summary' => ['required', 'string', 'max:600'],
            'process_summary' => ['required', 'string', 'max:1200'],
            'outputs' => ['required', 'array', 'min:1', 'max:12'],
            'outputs.*' => ['string', 'max:200'],
            'sort_order' => ['required', 'integer', 'min:0', 'max:999'],
            'is_active' => ['boolean'],
        ]);
    }

    private function validateEngagementModel(Request $request): array
    {
        return $request->validate([
            'code' => ['required', 'string', 'max:40'],
            'name' => ['required', 'string', 'max:100'],
            'cadence' => ['required', 'string', 'max:80'],
            'ideal_for' => ['required', 'string', 'max:500'],
            'includes' => ['required', 'array', 'min:1', 'max:10'],
            'includes.*' => ['string', 'max:200'],
            'default_disciplines' => ['nullable', 'array', 'max:10'],
            'default_disciplines.*' => ['string', 'max:140'],
            'default_budget_tier' => ['nullable', 'string', 'max:100'],
            'default_timeline' => ['nullable', 'string', 'max:100'],
            'is_highlighted' => ['boolean'],
            'sort_order' => ['required', 'integer', 'min:0', 'max:999'],
            'is_active' => ['boolean'],
        ]);
    }
}
