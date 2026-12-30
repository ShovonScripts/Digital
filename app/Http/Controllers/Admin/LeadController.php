<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\ConsultationRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LeadController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $this->queryStringParam($request, 'status', 'all');
        $search = mb_substr(trim($this->queryStringParam($request, 'search')), 0, 120);
        $showTrashed = $request->boolean('trashed');

        $query = $showTrashed
            ? ConsultationRequest::onlyTrashed()->with('convertedClient:id,client_code,company_name')->latest('deleted_at')
            : ConsultationRequest::query()->with('convertedClient:id,client_code,company_name')->latest();

        if (! $showTrashed && $status !== 'all' && array_key_exists($status, ConsultationRequest::STATUSES)) {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $escaped = $this->escapeLike($search);
            $query->where(function ($q) use ($escaped) {
                $q->whereRaw("full_name LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("company_name LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("email LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("reference_code LIKE ? ESCAPE '!'", ["%{$escaped}%"]);
            });
        }

        $leads = $query->paginate(20)->withQueryString();

        return Inertia::render('Admin/Leads', [
            'leads' => $leads,
            'trashedCount' => ($showTrashed && $search === '')
                ? $leads->total()
                : ConsultationRequest::onlyTrashed()->count(),
            'statuses' => ConsultationRequest::STATUSES,
            'filters' => [
                'status' => $status,
                'search' => $search,
                'trashed' => $showTrashed,
            ],
        ])->withViewData([
            'seo' => ['title' => 'Audit Leads | NDC Admin'],
        ]);
    }

    public function update(Request $request, ConsultationRequest $lead): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(array_keys(ConsultationRequest::STATUSES))],
            'consultant_notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $previousStatus = $lead->status;
        $lead->update($validated);

        AuditLog::record('lead.updated', $lead, [
            'reference_code' => $lead->reference_code,
            'status_from' => $previousStatus,
            'status_to' => $lead->status,
        ]);

        $message = "Lead {$lead->reference_code} updated.";

        if ($request->expectsJson()) {
            return response()->json([
                'message' => $message,
                'lead' => [
                    'id' => $lead->id,
                    'status' => $lead->status,
                    'consultant_notes' => $lead->consultant_notes,
                    'updated_at' => optional($lead->updated_at)->toIso8601String(),
                ],
            ]);
        }

        return back()->with('success', $message);
    }

    public function destroy(Request $request, ConsultationRequest $lead): RedirectResponse|JsonResponse
    {
        $ref = $lead->reference_code;
        $lead->delete();

        AuditLog::record('lead.trashed', $lead, ['reference_code' => $ref]);

        $message = "Lead {$ref} moved to Trash.";

        if ($request->expectsJson()) {
            return response()->json([
                'message' => $message,
                'id' => $lead->id,
            ]);
        }

        return back()->with('success', $message);
    }

    public function restore(Request $request, int $id): RedirectResponse|JsonResponse
    {
        $lead = ConsultationRequest::onlyTrashed()->with('convertedClient:id,client_code,company_name')->findOrFail($id);
        $lead->restore();

        AuditLog::record('lead.restored', $lead, ['reference_code' => $lead->reference_code]);

        $message = "Lead {$lead->reference_code} restored.";

        if ($request->expectsJson()) {
            return response()->json([
                'message' => $message,
                'lead' => $lead,
            ]);
        }

        return back()->with('success', $message);
    }

    public function export(Request $request): StreamedResponse
    {
        $status = $this->queryStringParam($request, 'status', 'all');
        $search = mb_substr(trim($this->queryStringParam($request, 'search')), 0, 120);
        $query = ConsultationRequest::query()->with('convertedClient:id,client_code')->latest();

        if ($status !== 'all' && array_key_exists($status, ConsultationRequest::STATUSES)) {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $escaped = $this->escapeLike($search);
            $query->where(function ($q) use ($escaped) {
                $q->whereRaw("full_name LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("company_name LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("email LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("reference_code LIKE ? ESCAPE '!'", ["%{$escaped}%"]);
            });
        }

        AuditLog::record('lead.exported', null, ['status_filter' => $status, 'has_search' => $search !== '']);

        $filename = 'ndc-audit-leads-'.now()->format('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($query) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, [
                'Reference',
                'Submitted At',
                'Status',
                'Full Name',
                'Company',
                'Email',
                'WhatsApp / Phone',
                'Website',
                'Stage',
                'Disciplines',
                'Budget Tier',
                'Timeline',
                'Preferred Channel',
                'Brief',
                'Consultant Notes',
                'Lead Source',
                'Landing Path',
                'Converted Client Code',
            ]);

            $sanitize = static function (?string $value): string {
                $v = (string) ($value ?? '');
                if ($v !== '' && preg_match('/^[\t\r\n ]*[=+\-@\t\r]/', $v)) {
                    return "'".$v;
                }

                return $v;
            };

            $query->chunk(200, function ($rows) use ($handle, $sanitize) {
                foreach ($rows as $lead) {
                    fputcsv($handle, [
                        $sanitize($lead->reference_code),
                        optional($lead->created_at)->toDateTimeString(),
                        $sanitize($lead->status),
                        $sanitize($lead->full_name),
                        $sanitize($lead->company_name),
                        $sanitize($lead->email),
                        $sanitize($lead->whatsapp_phone),
                        $sanitize($lead->website_url),
                        $sanitize($lead->business_stage),
                        $sanitize(implode('; ', $lead->selected_disciplines ?? [])),
                        $sanitize($lead->budget_tier),
                        $sanitize($lead->timeline),
                        $sanitize($lead->preferred_channel),
                        $sanitize($lead->brief),
                        $sanitize($lead->consultant_notes),
                        $sanitize($lead->lead_source),
                        $sanitize($lead->landing_path),
                        $sanitize($lead->convertedClient?->client_code),
                    ]);
                }
            });

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
