<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Client;
use App\Models\ClientContact;
use App\Models\ConsultationRequest;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ClientController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Client::class);

        $search = mb_substr(trim($this->queryStringParam($request, 'search')), 0, 120);
        $status = $this->queryStringParam($request, 'status', 'all');
        $showTrashed = $request->boolean('trashed');

        $selectColumns = [
            'id',
            'client_code',
            'company_name',
            'industry',
            'primary_email',
            'currency',
            'status',
            'account_manager_id',
            'created_at',
            'updated_at',
            'deleted_at',
        ];

        $query = $showTrashed
            ? Client::onlyTrashed()->select($selectColumns)->with(['accountManager:id,name'])->withCount('contacts')->latest('deleted_at')
            : Client::query()->select($selectColumns)->with(['accountManager:id,name'])->withCount('contacts')->latest('id');

        if (! $showTrashed && $status !== 'all' && array_key_exists($status, Client::STATUSES)) {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $escaped = $this->escapeLike($search);
            $query->where(function ($q) use ($escaped) {
                $q->whereRaw("company_name LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("client_code LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("primary_email LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("industry LIKE ? ESCAPE '!'", ["%{$escaped}%"]);
            });
        }

        $statsRow = Client::withTrashed()
            ->selectRaw("SUM(CASE WHEN deleted_at IS NULL THEN 1 ELSE 0 END) as total, SUM(CASE WHEN deleted_at IS NULL AND status = 'active' THEN 1 ELSE 0 END) as active_count, SUM(CASE WHEN deleted_at IS NULL AND status = 'onboarding' THEN 1 ELSE 0 END) as onboarding_count, SUM(CASE WHEN deleted_at IS NULL AND status = 'paused' THEN 1 ELSE 0 END) as paused_count, SUM(CASE WHEN deleted_at IS NOT NULL THEN 1 ELSE 0 END) as trashed_count")
            ->first();

        return Inertia::render('Admin/Clients', [
            'clients' => $query->paginate(15)->withQueryString(),
            'accountManagers' => User::query()
                ->whereIn('role', [User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT, User::ROLE_PROJECT_MANAGER])
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'role']),
            'statuses' => Client::STATUSES,
            'currencies' => Client::CURRENCIES,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'trashed' => $showTrashed,
            ],
            'stats' => [
                'total' => (int) ($statsRow->total ?? 0),
                'active' => (int) ($statsRow->active_count ?? 0),
                'onboarding' => (int) ($statsRow->onboarding_count ?? 0),
                'paused' => (int) ($statsRow->paused_count ?? 0),
            ],
            'trashedCount' => (int) ($statsRow->trashed_count ?? 0),
            'canManage' => $request->user()->can('create', Client::class),
            'canDelete' => $request->user()->isSuperAdmin(),
        ])->withViewData([
            'seo' => ['title' => 'Client CRM | NDC Admin'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', Client::class);

        $data = $this->validateClient($request);
        $contactName = trim((string) ($data['primary_contact_name'] ?? ''));
        $contactTitle = trim((string) ($data['primary_contact_title'] ?? ''));
        unset($data['primary_contact_name'], $data['primary_contact_title']);

        $data['primary_email'] = Str::lower(trim($data['primary_email']));
        $data['account_manager_id'] = ($data['account_manager_id'] ?? null) ?: $request->user()->id;

        $client = $this->createClientWithCodeRetry(function () use ($data, $contactName, $contactTitle, $request): Client {
            $data['client_code'] = Client::generateClientCode();
            $created = Client::create($data);

            if ($contactName !== '') {
                $created->contacts()->create([
                    'full_name' => $contactName,
                    'job_title' => $contactTitle !== '' ? $contactTitle : null,
                    'email' => $created->primary_email,
                    'phone' => $created->phone,
                    'is_primary' => true,
                    'is_billing_contact' => true,
                ]);
            }

            AuditLog::record('client.created', $created, [
                'client_code' => $created->client_code,
                'company_name' => $created->company_name,
                'status' => $created->status,
            ], $request->ip());

            return $created;
        });

        return redirect()->route('admin.clients.show', $client)
            ->with('success', "Client {$client->client_code} ({$client->company_name}) created.");
    }

    public function show(Request $request, Client $client): Response
    {
        Gate::authorize('view', $client);

        $client->load([
            'accountManager:id,name,email',
            'sourceConsultation:id,reference_code,full_name,email,company_name,business_stage,selected_disciplines,budget_tier,timeline,brief,lead_source,created_at',
            'contacts.user:id,email,is_active,last_login_at',
        ]);

        return Inertia::render('Admin/ClientShow', [
            'client' => $client,
            'accountManagers' => User::query()
                ->whereIn('role', [User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT, User::ROLE_PROJECT_MANAGER])
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'role']),
            'statuses' => Client::STATUSES,
            'currencies' => Client::CURRENCIES,
            'canEdit' => $request->user()->can('update', $client),
            'canDelete' => $request->user()->can('delete', $client),
        ])->withViewData([
            'seo' => ['title' => "{$client->company_name} | Client CRM"],
        ]);
    }

    public function update(Request $request, Client $client): RedirectResponse
    {
        Gate::authorize('update', $client);

        $data = $this->validateClient($request, isUpdate: true);
        $data['primary_email'] = Str::lower(trim($data['primary_email']));
        $oldStatus = $client->status;

        DB::transaction(function () use ($client, $data, $oldStatus, $request): void {
            $client->update($data);

            AuditLog::record('client.updated', $client, [
                'client_code' => $client->client_code,
                'status_from' => $oldStatus,
                'status_to' => $client->status,
            ], $request->ip());
        });

        return back()->with('success', "Client {$client->client_code} updated.");
    }

    public function destroy(Request $request, Client $client): RedirectResponse
    {
        Gate::authorize('delete', $client);

        DB::transaction(function () use ($client, $request): void {
            $code = $client->client_code;
            $client->delete();

            AuditLog::record('client.archived', $client, ['client_code' => $code], $request->ip());
        });

        return redirect()->route('admin.clients.index')->with('success', "Client {$client->client_code} archived.");
    }

    public function restore(Request $request, int $id): RedirectResponse
    {
        Gate::authorize('restore', Client::class);

        $client = Client::onlyTrashed()->findOrFail($id);

        DB::transaction(function () use ($client, $request): void {
            $client->restore();
            AuditLog::record('client.restored', $client, ['client_code' => $client->client_code], $request->ip());
        });

        return back()->with('success', "Client {$client->client_code} restored.");
    }

    /**
     * Zero-duplication conversion of a Strategy Audit Consultation Lead into a Client CRM record.
     */
    public function convertLead(Request $request, ConsultationRequest $lead): RedirectResponse
    {
        Gate::authorize('create', Client::class);

        $result = $this->runWithClientCodeRetry(function () use ($lead, $request): array {
            $lockedLead = ConsultationRequest::whereKey($lead->id)->lockForUpdate()->firstOrFail();

            if ($lockedLead->converted_client_id) {
                $existing = Client::withTrashed()->find($lockedLead->converted_client_id);
                if ($existing) {
                    return [
                        'client' => $existing,
                        'mode' => $existing->trashed() ? 'already_converted_archived' : 'already_converted',
                    ];
                }
            }

            $normalizedEmail = Str::lower(trim($lockedLead->email));

            // Check if a client with the same primary email already exists (link rather than duplicate)
            $matchedClient = Client::query()
                ->whereRaw('LOWER(primary_email) = ?', [$normalizedEmail])
                ->first();

            if ($matchedClient) {
                $lockedLead->update([
                    'status' => 'won',
                    'converted_client_id' => $matchedClient->id,
                    'converted_at' => now(),
                ]);

                $existingContact = $matchedClient->contacts()
                    ->where('email', $normalizedEmail)
                    ->first(['id']);

                if (! $existingContact) {
                    $matchedClient->contacts()->create([
                        'email' => $normalizedEmail,
                        'full_name' => $lockedLead->full_name,
                        'phone' => $lockedLead->whatsapp_phone,
                        'is_primary' => $matchedClient->contacts()->doesntExist(),
                    ]);
                }

                AuditLog::record('lead.linked_to_existing_client', $matchedClient, [
                    'reference_code' => $lockedLead->reference_code,
                    'client_code' => $matchedClient->client_code,
                ], $request->ip());

                return ['client' => $matchedClient, 'mode' => 'linked'];
            }

            $created = Client::create([
                'client_code' => Client::generateClientCode(),
                'company_name' => $lockedLead->company_name,
                'primary_email' => $normalizedEmail,
                'phone' => $lockedLead->whatsapp_phone,
                'website_url' => $lockedLead->website_url,
                'country_code' => 'GB',
                'currency' => 'GBP',
                'status' => Client::STATUS_ONBOARDING,
                'account_manager_id' => $lockedLead->assigned_to ?: $request->user()->id,
                'source_consultation_id' => $lockedLead->id,
                'internal_notes' => $lockedLead->consultant_notes,
            ]);

            $created->contacts()->create([
                'full_name' => $lockedLead->full_name,
                'email' => $normalizedEmail,
                'phone' => $lockedLead->whatsapp_phone,
                'is_primary' => true,
                'is_billing_contact' => true,
            ]);

            $lockedLead->update([
                'status' => 'won',
                'converted_client_id' => $created->id,
                'converted_at' => now(),
            ]);

            AuditLog::record('lead.converted_to_client', $created, [
                'reference_code' => $lockedLead->reference_code,
                'client_code' => $created->client_code,
            ], $request->ip());

            return ['client' => $created, 'mode' => 'created'];
        });

        $client = $result['client'];
        if ($result['mode'] === 'already_converted_archived') {
            return redirect()->route('admin.clients.index', ['trashed' => 1])
                ->with('success', "Lead {$lead->reference_code} is linked to archived client {$client->client_code} ({$client->company_name}). Restore the client from Archived to open it.");
        }

        $message = match ($result['mode']) {
            'already_converted' => "Lead {$lead->reference_code} is already linked to {$client->client_code} ({$client->company_name}).",
            'linked' => "Lead {$lead->reference_code} linked to existing client {$client->client_code} without duplication.",
            default => "Lead {$lead->reference_code} converted into client {$client->client_code} ({$client->company_name}).",
        };

        return redirect()->route('admin.clients.show', $client)->with('success', $message);
    }

    public function storeContact(Request $request, Client $client): RedirectResponse
    {
        Gate::authorize('manageContacts', $client);

        $validated = $request->validate([
            'full_name' => ['required', 'string', 'max:140'],
            'job_title' => ['nullable', 'string', 'max:120'],
            'email' => [
                'required',
                'email',
                'max:180',
                Rule::unique('client_contacts', 'email')->where('client_id', $client->id),
            ],
            'phone' => ['nullable', 'string', 'max:50'],
            'is_primary' => ['boolean'],
            'is_billing_contact' => ['boolean'],
        ]);

        $validated['email'] = Str::lower(trim($validated['email']));

        DB::transaction(function () use ($client, $validated, $request): void {
            if (! empty($validated['is_primary'])) {
                $client->contacts()->update(['is_primary' => false]);
            }

            $contact = $client->contacts()->create($validated);

            AuditLog::record('client.contact_added', $client, [
                'client_code' => $client->client_code,
                'contact_email' => $contact->email,
            ], $request->ip());
        });

        return back()->with('success', 'Client contact added.');
    }

    public function updateContact(Request $request, Client $client, ClientContact $contact): RedirectResponse
    {
        Gate::authorize('manageContacts', $client);
        abort_unless((int) $contact->client_id === (int) $client->id, 404);

        $validated = $request->validate([
            'full_name' => ['required', 'string', 'max:140'],
            'job_title' => ['nullable', 'string', 'max:120'],
            'email' => [
                'required',
                'email',
                'max:180',
                Rule::unique('client_contacts', 'email')
                    ->where('client_id', $client->id)
                    ->ignore($contact->id),
            ],
            'phone' => ['nullable', 'string', 'max:50'],
            'is_primary' => ['boolean'],
            'is_billing_contact' => ['boolean'],
        ]);

        $validated['email'] = Str::lower(trim($validated['email']));

        DB::transaction(function () use ($client, $contact, $validated, $request): void {
            if (! empty($validated['is_primary'])) {
                $client->contacts()->where('id', '!=', $contact->id)->update(['is_primary' => false]);
            }

            $contact->update($validated);

            AuditLog::record('client.contact_updated', $client, [
                'client_code' => $client->client_code,
                'contact_id' => $contact->id,
                'contact_email' => $contact->email,
            ], $request->ip());
        });

        return back()->with('success', 'Client contact updated.');
    }

    public function destroyContact(Request $request, Client $client, ClientContact $contact): RedirectResponse
    {
        Gate::authorize('manageContacts', $client);
        abort_unless((int) $contact->client_id === (int) $client->id, 404);

        DB::transaction(function () use ($client, $contact, $request): void {
            $email = $contact->email;
            if ($contact->user_id) {
                User::whereKey($contact->user_id)->update([
                    'is_active' => false,
                    'remember_token' => Str::random(60),
                ]);

                if (config('session.driver') === 'database') {
                    try {
                        DB::table(config('session.table', 'sessions'))
                            ->where('user_id', $contact->user_id)
                            ->delete();
                    } catch (\Throwable) {
                        // Safe fallback if session table is absent
                    }
                }
            }
            $contact->delete();

            AuditLog::record('client.contact_removed', $client, [
                'client_code' => $client->client_code,
                'contact_email' => $email,
            ], $request->ip());
        });

        return back()->with('success', 'Client contact removed.');
    }

    private function validateClient(Request $request, bool $isUpdate = false): array
    {
        return $request->validate([
            'company_name' => ['required', 'string', 'max:180'],
            'legal_name' => ['nullable', 'string', 'max:200'],
            'industry' => ['nullable', 'string', 'max:120'],
            'primary_email' => ['required', 'email', 'max:180'],
            'phone' => ['nullable', 'string', 'max:50'],
            'website_url' => ['nullable', 'url:http,https', 'max:255'],
            'billing_address' => ['nullable', 'string', 'max:1000'],
            'country_code' => ['required', 'string', 'max:8'],
            'currency' => ['required', Rule::in(Client::CURRENCIES)],
            'tax_vat_number' => ['nullable', 'string', 'max:80'],
            'status' => ['required', Rule::in(array_keys(Client::STATUSES))],
            'account_manager_id' => [
                'nullable',
                'integer',
                Rule::exists('users', 'id')
                    ->where('is_active', true)
                    ->whereIn('role', [User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT, User::ROLE_PROJECT_MANAGER]),
            ],
            'internal_notes' => ['nullable', 'string', 'max:5000'],
            ...(! $isUpdate ? [
                'primary_contact_name' => ['nullable', 'string', 'max:140'],
                'primary_contact_title' => ['nullable', 'string', 'max:120'],
            ] : []),
        ]);
    }

    private function createClientWithCodeRetry(callable $callback): Client
    {
        return $this->runWithClientCodeRetry($callback);
    }

    private function runWithClientCodeRetry(callable $callback): mixed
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
}
