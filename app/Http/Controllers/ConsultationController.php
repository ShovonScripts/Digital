<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreConsultationRequest;
use App\Models\ConsultationRequest;
use Illuminate\Http\RedirectResponse;

class ConsultationController extends Controller
{
    public function store(StoreConsultationRequest $request): RedirectResponse
    {
        $data = $request->validated();
        unset($data['company_fax']);

        $websiteUrl = trim((string) ($data['website_url'] ?? ''));
        if ($websiteUrl !== '' && ! preg_match('#^https?://#i', $websiteUrl)) {
            $websiteUrl = 'https://'.$websiteUrl;
        }

        $inquiry = ConsultationRequest::create([
            ...$data,
            'website_url' => $websiteUrl !== '' ? $websiteUrl : null,
            'reference_code' => ConsultationRequest::generateReferenceCode(),
            'status' => 'new',
            'ip_address' => $request->ip(),
        ]);

        return back()->with([
            'success' => 'Your Strategy Audit brief has been received. A senior consultant will respond within one business day.',
            'reference_code' => $inquiry->reference_code,
        ]);
    }
}
