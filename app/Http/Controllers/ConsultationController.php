<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreConsultationRequest;
use App\Mail\ConsultationConfirmationClientMail;
use App\Mail\ConsultationReceivedAdminMail;
use App\Models\ConsultationRequest;
use App\Models\SiteSetting;
use App\Services\TelegramNotifier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class ConsultationController extends Controller
{
    public function store(StoreConsultationRequest $request): RedirectResponse
    {
        $data = $request->validated();
        unset($data['company_fax'], $data['_form_started_at'], $data['cf_turnstile_response']);

        $normalizedEmail = strtolower(trim($data['email']));
        $normalizedCompany = trim($data['company_name']);
        $normalizedBrief = trim($data['brief']);

        $websiteUrl = trim((string) ($data['website_url'] ?? ''));
        if ($websiteUrl !== '' && ! preg_match('#^https?://#i', $websiteUrl)) {
            $websiteUrl = 'https://'.$websiteUrl;
        }

        $attribution = $request->hasSession()
            ? (array) $request->session()->get('ndc_attribution', [])
            : [];

        $lockKey = 'ndc_audit_dup:'.sha1($normalizedEmail.'|'.$normalizedCompany.'|'.$normalizedBrief);

        $createOrFind = static function () use ($data, $normalizedEmail, $normalizedCompany, $normalizedBrief, $websiteUrl, $request, $attribution): array {
            // Idempotent 5-minute duplicate guard (prevents double-click / concurrent duplicate leads & emails)
            $existing = ConsultationRequest::query()
                ->where('email', $normalizedEmail)
                ->where('company_name', $normalizedCompany)
                ->where('brief', $normalizedBrief)
                ->where('created_at', '>=', now()->subMinutes(5))
                ->latest('id')
                ->first();

            if ($existing) {
                return ['lead' => $existing, 'duplicate' => true];
            }

            $inquiry = ConsultationRequest::create([
                ...$data,
                'email' => $normalizedEmail,
                'company_name' => $normalizedCompany,
                'brief' => $normalizedBrief,
                'website_url' => $websiteUrl !== '' ? $websiteUrl : null,
                'reference_code' => ConsultationRequest::generateReferenceCode(),
                'status' => 'new',
                'ip_address' => $request->ip(),
                'lead_source' => $attribution['lead_source'] ?? 'Direct',
                'referrer_url' => $attribution['referrer_url'] ?? null,
                'landing_path' => $attribution['landing_path'] ?? '/audit',
            ]);

            return ['lead' => $inquiry, 'duplicate' => false];
        };

        $result = Cache::lock($lockKey, 10)->block(5, $createOrFind);

        if ($result['duplicate']) {
            return back()->with([
                'success' => 'Your Strategy Audit brief has already been logged. A senior consultant will respond within one business day.',
                'reference_code' => $result['lead']->reference_code,
            ]);
        }

        $inquiry = $result['lead'];

        $site = SiteSetting::getAllCached();
        $adminEmail = $site['contact_email'] ?? config('mail.from.address');

        try {
            if ($adminEmail) {
                Mail::to($adminEmail)->queue(new ConsultationReceivedAdminMail($inquiry, $site));
            }
            Mail::to($inquiry->email)->queue(new ConsultationConfirmationClientMail($inquiry, $site));
        } catch (\Throwable $e) {
            Log::warning('mail.queue_failed', [
                'mailable' => 'consultation_audit',
                'reference_code' => $inquiry->reference_code,
                'exception' => $e::class,
                'error' => $e->getMessage(),
            ]);
        }

        app(TelegramNotifier::class)->notifyNewLead($inquiry);

        return back()->with([
            'success' => 'Your Strategy Audit brief has been received. A confirmation email is queued for delivery shortly, and a senior consultant will respond within one business day.',
            'reference_code' => $inquiry->reference_code,
        ]);
    }
}
