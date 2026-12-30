<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\ConsultationRequest;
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
        $status = (string) $request->query('status', 'all');
        $search = trim((string) $request->query('search', ''));
        $showTrashed = $request->boolean('trashed');

        $query = $showTrashed
            ? ConsultationRequest::onlyTrashed()->with('convertedClient:id,client_code,company_name')->latest('deleted_at')
            : ConsultationRequest::query()->with('convertedClient:id,client_code,company_name')->latest();

        if (! $showTrashed && $status !== 'all' && array_key_exists($status, ConsultationRequest::STATUSES)) {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                    ->orWhere('company_name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('reference_code', 'like', "%{$search}%");
            });
        }

        return Inertia::render('Admin/Leads', [
            'leads' => $query->paginate(20)->withQueryString(),
            'trashedCount' => ConsultationRequest::onlyTrashed()->count(),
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

    public function update(Request $request, ConsultationRequest $lead): RedirectResponse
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

        return back()->with('success', "Lead {$lead->reference_code} updated.");
    }

    public function destroy(ConsultationRequest $lead): RedirectResponse
    {
        $ref = $lead->reference_code;
        $lead->delete();

        AuditLog::record('lead.trashed', $lead, ['reference_code' => $ref]);

        return back()->with('success', "Lead {$ref} moved to Trash.");
    }

    public function restore(int $id): RedirectResponse
    {
        $lead = ConsultationRequest::onlyTrashed()->findOrFail($id);
        $lead->restore();

        AuditLog::record('lead.restored', $lead, ['reference_code' => $lead->reference_code]);

        return back()->with('success', "Lead {$lead->reference_code} restored.");
    }

    public function export(Request $request): StreamedResponse
    {
        $status = (string) $request->query('status', 'all');
        $query = ConsultationRequest::query()->latest();

        if ($status !== 'all' && array_key_exists($status, ConsultationRequest::STATUSES)) {
            $query->where('status', $status);
        }

        AuditLog::record('lead.exported', null, ['status_filter' => $status]);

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
