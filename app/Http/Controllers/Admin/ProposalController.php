<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Controllers\PublicProposalController;
use App\Models\AuditLog;
use App\Models\Client;
use App\Models\Proposal;
use App\Models\ProposalItem;
use App\Models\SiteSetting;
use App\Models\User;
use App\Support\Money;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProposalController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Proposal::class);

        $search = mb_substr(trim($this->queryStringParam($request, 'search')), 0, 120);
        $status = $this->queryStringParam($request, 'status', 'all');
        $clientId = $this->queryStringParam($request, 'client_id');

        $query = Proposal::query()
            ->select([
                'id',
                'proposal_number',
                'version',
                'client_id',
                'created_by',
                'title',
                'currency',
                'total_minor',
                'status',
                'valid_until',
                'sent_at',
                'created_at',
                'updated_at',
            ])
            ->with(['client:id,client_code,company_name,currency', 'creator:id,name'])
            ->latest('id');

        $today = now()->toDateString();

        if ($status === Proposal::STATUS_EXPIRED) {
            $query->where(function ($q) use ($today) {
                $q->where('status', Proposal::STATUS_EXPIRED)
                    ->orWhere(function ($oq) use ($today) {
                        $oq->whereIn('status', [Proposal::STATUS_SENT, Proposal::STATUS_VIEWED])
                            ->whereNotNull('valid_until')
                            ->where('valid_until', '<', $today);
                    });
            });
        } elseif ($status !== 'all' && array_key_exists($status, Proposal::STATUSES)) {
            $query->where('status', $status);
        }

        if ($clientId !== '' && ctype_digit($clientId)) {
            $query->where('client_id', (int) $clientId);
        }

        if ($search !== '') {
            $escaped = $this->escapeLike($search);
            $query->where(function ($q) use ($escaped) {
                $q->whereRaw("proposal_number LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("title LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereHas('client', fn ($cq) => $cq->whereRaw("company_name LIKE ? ESCAPE '!'", ["%{$escaped}%"]));
            });
        }

        $statsRow = Proposal::query()
            ->selectRaw(
                "COUNT(*) as total, SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft_count, SUM(CASE WHEN status IN ('sent', 'viewed') AND (valid_until IS NULL OR valid_until >= ?) THEN 1 ELSE 0 END) as open_count, SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) as accepted_count, SUM(CASE WHEN status = 'expired' OR (status IN ('sent', 'viewed') AND valid_until IS NOT NULL AND valid_until < ?) THEN 1 ELSE 0 END) as expired_count",
                [$today, $today]
            )
            ->first();

        return Inertia::render('Admin/Proposals', [
            'proposals' => $query->paginate(15)->withQueryString(),
            'clients' => Client::query()->orderBy('company_name')->get(['id', 'client_code', 'company_name', 'currency']),
            'statuses' => Proposal::STATUSES,
            'currencies' => Client::CURRENCIES,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'client_id' => $clientId ? (string) $clientId : '',
            ],
            'stats' => [
                'total' => (int) ($statsRow->total ?? 0),
                'draft' => (int) ($statsRow->draft_count ?? 0),
                'open' => (int) ($statsRow->open_count ?? 0),
                'accepted' => (int) ($statsRow->accepted_count ?? 0),
                'expired' => (int) ($statsRow->expired_count ?? 0),
            ],
            'canCreate' => $request->user()->can('create', Proposal::class),
        ])->withViewData([
            'seo' => ['title' => 'Proposals & Quotations | NDC Admin'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', Proposal::class);

        $validated = $this->validateProposal($request);
        $client = Client::findOrFail($validated['client_id']);
        $calc = Money::calculateLines(
            $validated['items'],
            Money::toMinor($validated['discount'] ?? 0),
            (float) ($validated['tax_rate'] ?? 0)
        );

        $proposal = $this->runWithProposalNumberRetry(function () use ($validated, $client, $calc, $request): Proposal {
            $created = Proposal::create([
                'proposal_number' => Proposal::generateProposalNumber(),
                'version' => 1,
                'client_id' => $client->id,
                'consultation_request_id' => $client->source_consultation_id,
                'created_by' => $request->user()->id,
                'title' => trim($validated['title']),
                'executive_summary' => $validated['executive_summary'] ?? null,
                'scope_markdown' => $validated['scope_markdown'] ?? null,
                'terms_conditions' => $validated['terms_conditions'] ?? null,
                'currency' => $validated['currency'] ?? $client->currency,
                'subtotal_minor' => $calc['subtotal_minor'],
                'discount_minor' => $calc['discount_minor'],
                'tax_rate' => round((float) ($validated['tax_rate'] ?? 0), 2),
                'tax_minor' => $calc['tax_minor'],
                'total_minor' => $calc['total_minor'],
                'status' => Proposal::STATUS_DRAFT,
                'valid_until' => $validated['valid_until'] ?? now()->addDays(14)->toDateString(),
            ]);

            $this->insertProposalItems($created, $calc['items']);

            AuditLog::record('proposal.created', $created, [
                'proposal_number' => $created->proposal_number,
                'client_code' => $client->client_code,
                'total_minor' => $created->total_minor,
                'currency' => $created->currency,
            ], $request->ip());

            return $created;
        });

        return redirect()->route('admin.proposals.show', $proposal)
            ->with('success', "Draft proposal {$proposal->proposal_number} created.");
    }

    public function show(Request $request, Proposal $proposal): Response
    {
        Gate::authorize('view', $proposal);

        $proposal->load(['client:id,client_code,company_name,primary_email,currency', 'creator:id,name', 'items']);

        return Inertia::render('Admin/ProposalShow', [
            'proposal' => $proposal,
            'effectiveStatus' => $proposal->effectiveStatus(),
            'shareUrl' => $proposal->shareUrl(),
            'statuses' => Proposal::STATUSES,
            'currencies' => Client::CURRENCIES,
            'canEdit' => $request->user()->can('update', $proposal),
            'canSend' => $request->user()->can('send', $proposal),
            'canClone' => $request->user()->can('cloneVersion', $proposal),
            'canDelete' => $request->user()->can('delete', $proposal),
        ])->withViewData([
            'seo' => ['title' => "{$proposal->proposal_number} | NDC Proposals"],
        ]);
    }

    public function update(Request $request, Proposal $proposal): RedirectResponse
    {
        // Enforce role authorization before immutability validation so read-only roles always get 403.
        abort_unless(
            $request->user()->is_active && $request->user()->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT),
            403
        );

        if (! $proposal->isEditable()) {
            throw ValidationException::withMessages([
                'status' => 'Sent or finalized proposals are immutable. Clone a new version to make revisions.',
            ]);
        }

        Gate::authorize('update', $proposal);

        $validated = $this->validateProposal($request, isUpdate: true);
        $calc = Money::calculateLines(
            $validated['items'],
            Money::toMinor($validated['discount'] ?? 0),
            (float) ($validated['tax_rate'] ?? 0)
        );

        DB::transaction(function () use ($proposal, $validated, $calc, $request): void {
            $proposal->update([
                'title' => trim($validated['title']),
                'executive_summary' => $validated['executive_summary'] ?? null,
                'scope_markdown' => $validated['scope_markdown'] ?? null,
                'terms_conditions' => $validated['terms_conditions'] ?? null,
                'currency' => $validated['currency'] ?? $proposal->currency,
                'subtotal_minor' => $calc['subtotal_minor'],
                'discount_minor' => $calc['discount_minor'],
                'tax_rate' => round((float) ($validated['tax_rate'] ?? 0), 2),
                'tax_minor' => $calc['tax_minor'],
                'total_minor' => $calc['total_minor'],
                'valid_until' => $validated['valid_until'] ?? $proposal->valid_until,
            ]);

            $proposal->items()->delete();
            $this->insertProposalItems($proposal, $calc['items']);

            AuditLog::record('proposal.updated', $proposal, [
                'proposal_number' => $proposal->proposal_number,
                'total_minor' => $proposal->total_minor,
            ], $request->ip());
        });

        return back()->with('success', "Proposal {$proposal->proposal_number} updated.");
    }

    public function send(Request $request, Proposal $proposal): RedirectResponse
    {
        abort_unless(
            $request->user()->is_active && $request->user()->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT),
            403
        );

        if (! $proposal->isEditable()) {
            throw ValidationException::withMessages([
                'status' => 'Only draft proposals can be sent to a client.',
            ]);
        }

        Gate::authorize('send', $proposal);

        if ($proposal->items()->doesntExist()) {
            throw ValidationException::withMessages([
                'items' => 'Add at least one pricing line item before sending this proposal.',
            ]);
        }

        DB::transaction(function () use ($proposal, $request): void {
            $proposal->update([
                'status' => Proposal::STATUS_SENT,
                'sent_at' => now(),
            ]);

            AuditLog::record('proposal.sent', $proposal, [
                'proposal_number' => $proposal->proposal_number,
                'total_minor' => $proposal->total_minor,
                'currency' => $proposal->currency,
            ], $request->ip());
        });

        return back()->with('success', "Proposal {$proposal->proposal_number} locked and marked Sent to Client.");
    }

    public function cloneVersion(Request $request, Proposal $proposal): RedirectResponse
    {
        Gate::authorize('cloneVersion', $proposal);

        $proposal->load('items');

        $cloned = $this->runWithProposalNumberRetry(function () use ($proposal, $request): Proposal {
            $rootId = $proposal->parent_proposal_id ?: $proposal->id;
            $nextVersion = (int) Proposal::withTrashed()
                ->where(function ($q) use ($rootId) {
                    $q->where('id', $rootId)->orWhere('parent_proposal_id', $rootId);
                })
                ->max('version') + 1;

            $baseNumber = preg_replace('/-V\d+$/', '', $proposal->proposal_number);
            $newNumber = "{$baseNumber}-V{$nextVersion}";
            if (Proposal::withTrashed()->where('proposal_number', $newNumber)->exists()) {
                $newNumber = Proposal::generateProposalNumber();
            }

            $copy = Proposal::create([
                'proposal_number' => $newNumber,
                'version' => $nextVersion,
                'parent_proposal_id' => $rootId,
                'client_id' => $proposal->client_id,
                'consultation_request_id' => $proposal->consultation_request_id,
                'created_by' => $request->user()->id,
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
                'status' => Proposal::STATUS_DRAFT,
                'valid_until' => now()->addDays(14)->toDateString(),
            ]);

            $this->insertProposalItems(
                $copy,
                $proposal->items->map(fn ($item) => [
                    'title' => $item->title,
                    'description' => $item->description,
                    'quantity' => $item->quantity,
                    'unit_price_minor' => $item->unit_price_minor,
                    'line_total_minor' => $item->line_total_minor,
                    'sort_order' => $item->sort_order,
                ])->all()
            );

            AuditLog::record('proposal.version_cloned', $copy, [
                'from_proposal' => $proposal->proposal_number,
                'new_proposal' => $copy->proposal_number,
                'version' => $copy->version,
            ], $request->ip());

            return $copy;
        });

        return redirect()->route('admin.proposals.show', $cloned)
            ->with('success', "Version {$cloned->version} ({$cloned->proposal_number}) created as a new editable draft.");
    }

    public function print(Proposal $proposal): HttpResponse
    {
        Gate::authorize('view', $proposal);

        $proposal->load(['client', 'creator:id,name', 'items']);

        return response()->view('print.proposal', [
            'proposal' => $proposal,
            'site' => SiteSetting::getAllCached(),
        ]);
    }

    public function pdf(Proposal $proposal): HttpResponse
    {
        Gate::authorize('view', $proposal);
        $proposal->load(['client', 'items']);

        return PublicProposalController::renderPdfResponse($proposal);
    }

    public function generateShareLink(Request $request, Proposal $proposal): RedirectResponse
    {
        abort_unless(
            $request->user()->is_active && $request->user()->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT),
            403
        );

        $token = Str::random(48);
        $proposal->update([
            'share_enabled' => true,
            'share_token_hash' => hash('sha256', $token),
            'share_token_encrypted' => Crypt::encryptString($token),
        ]);

        AuditLog::record('proposal.share_link_created', $proposal, [
            'proposal_number' => $proposal->proposal_number,
        ], $request->ip());

        return back()->with('success', 'Secure client review link generated.');
    }

    public function revokeShareLink(Request $request, Proposal $proposal): RedirectResponse
    {
        abort_unless(
            $request->user()->is_active && $request->user()->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT),
            403
        );

        $proposal->update([
            'share_enabled' => false,
            'share_token_hash' => null,
            'share_token_encrypted' => null,
        ]);

        AuditLog::record('proposal.share_link_revoked', $proposal, [
            'proposal_number' => $proposal->proposal_number,
        ], $request->ip());

        return back()->with('success', 'Client review link revoked.');
    }

    public function updatePaymentLink(Request $request, Proposal $proposal): RedirectResponse
    {
        abort_unless(
            $request->user()->is_active && $request->user()->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT, User::ROLE_FINANCE),
            403
        );

        $validated = $request->validate([
            'stripe_payment_url' => ['nullable', 'url:https', 'max:500'],
        ], [
            'stripe_payment_url.url' => 'Payment link must be a valid https:// URL (e.g. Stripe Payment Link).',
        ]);

        $proposal->update([
            'stripe_payment_url' => trim((string) ($validated['stripe_payment_url'] ?? '')) ?: null,
        ]);

        AuditLog::record('proposal.payment_link_updated', $proposal, [
            'proposal_number' => $proposal->proposal_number,
            'has_link' => filled($proposal->stripe_payment_url),
        ], $request->ip());

        return back()->with('success', 'Payment link updated.');
    }

    public function destroy(Request $request, Proposal $proposal): RedirectResponse
    {
        Gate::authorize('delete', $proposal);

        DB::transaction(function () use ($proposal, $request): void {
            $num = $proposal->proposal_number;
            $proposal->delete();
            AuditLog::record('proposal.archived', $proposal, ['proposal_number' => $num], $request->ip());
        });

        return redirect()->route('admin.proposals.index')->with('success', "Proposal {$proposal->proposal_number} archived.");
    }

    private function insertProposalItems(Proposal $proposal, array $items): void
    {
        if ($items === []) {
            return;
        }

        $now = now();
        $rows = array_map(fn (array $item) => [
            'proposal_id' => $proposal->id,
            'title' => $item['title'],
            'description' => $item['description'] ?? null,
            'quantity' => $item['quantity'],
            'unit_price_minor' => $item['unit_price_minor'],
            'line_total_minor' => $item['line_total_minor'],
            'sort_order' => $item['sort_order'],
            'created_at' => $now,
            'updated_at' => $now,
        ], $items);

        ProposalItem::insert($rows);
    }

    private function runWithProposalNumberRetry(callable $callback): Proposal
    {
        $attempts = 0;
        while (true) {
            try {
                return DB::transaction($callback);
            } catch (QueryException $e) {
                $attempts++;
                $isUnique = str_contains($e->getMessage(), 'UNIQUE')
                    || in_array((string) $e->getCode(), ['23000', '23505'], true);
                if ($attempts >= 3 || ! $isUnique) {
                    throw $e;
                }
            }
        }
    }

    private function validateProposal(Request $request, bool $isUpdate = false): array
    {
        return $request->validate([
            ...(! $isUpdate ? ['client_id' => ['required', 'integer', Rule::exists('clients', 'id')->whereNull('deleted_at')]] : []),
            'title' => ['required', 'string', 'max:200'],
            'executive_summary' => ['nullable', 'string', 'max:2000'],
            'scope_markdown' => ['nullable', 'string', 'max:20000'],
            'terms_conditions' => ['nullable', 'string', 'max:5000'],
            'currency' => ['required', Rule::in(Client::CURRENCIES)],
            'discount' => ['nullable', 'numeric', 'min:0', 'max:10000000'],
            'tax_rate' => ['nullable', 'numeric', 'min:0', 'max:50'],
            'valid_until' => ['nullable', 'date'],
            'items' => ['required', 'array', 'min:1', 'max:40'],
            'items.*.title' => ['required', 'string', 'max:180'],
            'items.*.description' => ['nullable', 'string', 'max:1000'],
            'items.*.quantity' => ['required', 'numeric', 'min:0.01', 'max:10000'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0', 'max:10000000'],
        ]);
    }
}
