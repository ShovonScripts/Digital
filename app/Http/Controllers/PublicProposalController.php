<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Proposal;
use App\Models\SiteSetting;
use App\Services\TelegramNotifier;
use Dompdf\Dompdf;
use Dompdf\Options;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class PublicProposalController extends Controller
{
    public function show(string $token): HttpResponse
    {
        $proposal = $this->findSharedProposal($token);
        $proposal->load(['client:id,company_name,legal_name,primary_email,billing_address', 'items']);

        if ($proposal->status === Proposal::STATUS_SENT && ! $proposal->isExpired()) {
            $proposal->update([
                'status' => Proposal::STATUS_VIEWED,
                'viewed_at' => $proposal->viewed_at ?? now(),
            ]);

            AuditLog::record('proposal.client_viewed', $proposal, [
                'proposal_number' => $proposal->proposal_number,
            ]);
            app(TelegramNotifier::class)->notifyProposalEvent($proposal, 'viewed');
        } elseif ($proposal->viewed_at === null) {
            $proposal->forceFill(['viewed_at' => now()])->saveQuietly();
        }

        $response = Inertia::render('ProposalClientView', [
            'token' => $token,
            'proposal' => [
                'proposal_number' => $proposal->proposal_number,
                'version' => $proposal->version,
                'title' => $proposal->title,
                'executive_summary' => $proposal->executive_summary,
                'scope_markdown' => $proposal->scope_markdown,
                'terms_conditions' => $proposal->terms_conditions,
                'currency' => $proposal->currency,
                'subtotal_minor' => $proposal->subtotal_minor,
                'discount_minor' => $proposal->discount_minor,
                'tax_rate' => $proposal->tax_rate,
                'tax_minor' => $proposal->tax_minor,
                'total_minor' => $proposal->total_minor,
                'status' => $proposal->status,
                'effective_status' => $proposal->effectiveStatus(),
                'can_respond' => $proposal->canClientRespond(),
                'valid_until' => $proposal->valid_until?->toDateString(),
                'created_at' => $proposal->created_at?->toIso8601String(),
                'accepted_at' => $proposal->accepted_at?->toIso8601String(),
                'accepted_by_name' => $proposal->accepted_by_name,
                'client_feedback' => $proposal->client_feedback,
                'stripe_payment_url' => $proposal->stripe_payment_url,
                'client' => $proposal->client,
                'items' => $proposal->items,
            ],
            'statuses' => Proposal::STATUSES,
        ])->withViewData([
            'seo' => [
                'title' => "{$proposal->proposal_number} — Proposal Review",
                'description' => 'Private commercial proposal.',
                'type' => 'website',
            ],
        ])->toResponse(request());

        $response->headers->set('X-Robots-Tag', 'noindex, nofollow');
        $response->headers->set('Cache-Control', 'no-store, private');

        return $response;
    }

    public function respond(Request $request, string $token): RedirectResponse
    {
        $proposal = $this->findSharedProposal($token);

        if (! $proposal->canClientRespond()) {
            return back()->with('error', 'This proposal is no longer open for response.');
        }

        $validated = $request->validate([
            'decision' => ['required', 'in:accepted,revision_requested'],
            'accepted_by_name' => ['required_if:decision,accepted', 'nullable', 'string', 'max:140'],
            'confirm_terms' => ['required_if:decision,accepted', 'nullable', 'accepted'],
            'client_feedback' => ['required_if:decision,revision_requested', 'nullable', 'string', 'max:2000'],
        ], [
            'accepted_by_name.required_if' => 'Please type your full name to electronically accept this proposal.',
            'confirm_terms.accepted' => 'Please confirm acceptance of the scope and commercial terms.',
            'client_feedback.required_if' => 'Please explain what revisions you would like requested.',
        ]);

        $decision = $validated['decision'];

        DB::transaction(function () use ($proposal, $validated, $decision, $request): void {
            if ($decision === Proposal::STATUS_ACCEPTED) {
                $proposal->update([
                    'status' => Proposal::STATUS_ACCEPTED,
                    'accepted_at' => now(),
                    'accepted_by_name' => trim((string) $validated['accepted_by_name']),
                    'accepted_ip' => $request->ip(),
                    'client_feedback' => trim((string) ($validated['client_feedback'] ?? '')) ?: $proposal->client_feedback,
                ]);
            } else {
                $proposal->update([
                    'status' => Proposal::STATUS_REVISION_REQUESTED,
                    'client_feedback' => trim((string) $validated['client_feedback']),
                ]);
            }

            AuditLog::record("proposal.client_{$decision}", $proposal, [
                'proposal_number' => $proposal->proposal_number,
                'by' => $validated['accepted_by_name'] ?? null,
            ], $request->ip());
        });

        app(TelegramNotifier::class)->notifyProposalEvent(
            $proposal->fresh('client'),
            $decision,
            $validated['client_feedback'] ?? ($validated['accepted_by_name'] ?? null)
        );

        return back()->with(
            'success',
            $decision === Proposal::STATUS_ACCEPTED
                ? 'Thank you — this proposal has been formally accepted. Our team will follow up shortly.'
                : 'Your revision request has been sent to your consultant.'
        );
    }

    public function pdf(string $token): HttpResponse
    {
        $proposal = $this->findSharedProposal($token);
        $proposal->load(['client', 'items']);

        return self::renderPdfResponse($proposal);
    }

    public static function renderPdfResponse(Proposal $proposal): HttpResponse
    {
        $html = view('print.proposal-pdf', [
            'proposal' => $proposal,
            'site' => SiteSetting::getAllCached(),
        ])->render();

        $options = new Options;
        $options->set('isRemoteEnabled', false);
        $options->set('defaultFont', 'DejaVu Sans');

        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($html, 'UTF-8');
        $dompdf->setPaper('A4', 'portrait');
        $dompdf->render();

        $filename = preg_replace('/[^A-Za-z0-9_-]+/', '-', $proposal->proposal_number).'-v'.$proposal->version.'.pdf';

        return response($dompdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            'Cache-Control' => 'no-store, private',
            'X-Robots-Tag' => 'noindex, nofollow',
        ]);
    }

    private function findSharedProposal(string $token): Proposal
    {
        abort_if(strlen($token) < 20, 404);
        $hash = hash('sha256', $token);

        return Proposal::query()
            ->where('share_enabled', true)
            ->where('share_token_hash', $hash)
            ->firstOrFail();
    }
}
