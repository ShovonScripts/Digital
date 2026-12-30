<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ConsultationRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class LeadController extends Controller
{
    public function index(Request $request): Response
    {
        $status = (string) $request->query('status', 'all');
        $search = trim((string) $request->query('search', ''));

        $query = ConsultationRequest::query()->latest();

        if ($status !== 'all' && array_key_exists($status, ConsultationRequest::STATUSES)) {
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
            'leads' => $query->get(),
            'statuses' => ConsultationRequest::STATUSES,
            'filters' => [
                'status' => $status,
                'search' => $search,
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

        $lead->update($validated);

        return back()->with('success', "Lead {$lead->reference_code} updated.");
    }

    public function destroy(ConsultationRequest $lead): RedirectResponse
    {
        $ref = $lead->reference_code;
        $lead->delete();

        return back()->with('success', "Lead {$ref} deleted.");
    }
}
