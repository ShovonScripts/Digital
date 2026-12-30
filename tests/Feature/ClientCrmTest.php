<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Client;
use App\Models\ConsultationRequest;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ClientCrmTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_zero_duplication_lead_conversion_and_client_contact_lifecycle(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        $lead1 = ConsultationRequest::create([
            'reference_code' => 'NDC-2026-CV01',
            'full_name' => 'Alistair Vance',
            'email' => 'alistair@vance-logistics.co.uk',
            'company_name' => 'Vance Logistics UK',
            'website_url' => 'https://vance-logistics.co.uk',
            'whatsapp_phone' => '+44 7700 900123',
            'business_stage' => 'Established SME',
            'selected_disciplines' => ['strategic-consultancy', 'web-app-engineering'],
            'budget_tier' => '£10,000 – £25,000',
            'timeline' => 'Within 30 days',
            'brief' => 'Full platform rebuild and integrated video production retainer.',
            'preferred_channel' => 'email',
            'status' => 'qualified',
            'lead_source' => 'LinkedIn',
        ]);

        // 1. Convert lead into client
        $this->actingAs($admin)
            ->post("/admin/leads/{$lead1->id}/convert")
            ->assertRedirect();

        $this->assertSame(1, Client::count());
        $client = Client::firstOrFail();
        $this->assertSame('Vance Logistics UK', $client->company_name);
        $this->assertSame($lead1->id, $client->source_consultation_id);
        $this->assertSame(1, $client->contacts()->count());

        $lead1->refresh();
        $this->assertSame('won', $lead1->status);
        $this->assertSame($client->id, $lead1->converted_client_id);

        // 2. Converting the SAME lead again must NOT create a duplicate client
        $this->actingAs($admin)
            ->post("/admin/leads/{$lead1->id}/convert")
            ->assertRedirect(route('admin.clients.show', $client));
        $this->assertSame(1, Client::count());

        // 3. A second lead with the same email links to the EXISTING client instead of duplicating
        $lead2 = ConsultationRequest::create([
            'reference_code' => 'NDC-2026-CV02',
            'full_name' => 'Alistair Vance',
            'email' => 'ALISTAIR@vance-logistics.co.uk',
            'company_name' => 'Vance Logistics UK',
            'business_stage' => 'Established SME',
            'selected_disciplines' => ['digital-marketing'],
            'budget_tier' => '£5,000 – £10,000',
            'timeline' => 'Immediate',
            'brief' => 'Follow-up paid acquisition campaign request.',
            'preferred_channel' => 'email',
            'status' => 'new',
        ]);

        $this->actingAs($admin)
            ->post("/admin/leads/{$lead2->id}/convert")
            ->assertRedirect(route('admin.clients.show', $client));

        $this->assertSame(1, Client::count());
        $this->assertSame($client->id, $lead2->fresh()->converted_client_id);

        // 4. Add second billing contact and verify ClientShow renders cleanly
        $this->actingAs($admin)->post("/admin/clients/{$client->id}/contacts", [
            'full_name' => 'Elena Rostova',
            'job_title' => 'Finance Controller',
            'email' => 'accounts@vance-logistics.co.uk',
            'is_primary' => false,
            'is_billing_contact' => true,
        ])->assertRedirect();

        $this->assertSame(2, $client->contacts()->count());
        $this->actingAs($admin)->get("/admin/clients/{$client->id}")->assertOk();

        // 5. Archive & restore by Super Admin
        $this->actingAs($admin)->delete("/admin/clients/{$client->id}")->assertRedirect();
        $this->assertSoftDeleted('clients', ['id' => $client->id]);

        $this->actingAs($admin)->post("/admin/clients/{$client->id}/restore")->assertRedirect();
        $this->assertNotSoftDeleted('clients', ['id' => $client->id]);

        $this->assertTrue(AuditLog::where('action', 'lead.converted_to_client')->exists());
        $this->assertTrue(AuditLog::where('action', 'lead.linked_to_existing_client')->exists());
        $this->assertTrue(AuditLog::where('action', 'client.contact_added')->exists());
        $this->assertTrue(AuditLog::where('action', 'client.archived')->exists());
        $this->assertTrue(AuditLog::where('action', 'client.restored')->exists());
    }

    public function test_client_crm_rbac_isolation_enforced(): void
    {
        $editor = (new User)->forceFill([
            'name' => 'Editor',
            'email' => 'crm-editor@ndc-agency.co.uk',
            'password' => Hash::make('EditorPass2027!'),
            'role' => User::ROLE_EDITOR,
            'is_active' => true,
        ]);
        $editor->save();

        $consultant = (new User)->forceFill([
            'name' => 'Consultant',
            'email' => 'crm-consultant@ndc-agency.co.uk',
            'password' => Hash::make('ConsultPass2027!'),
            'role' => User::ROLE_CONSULTANT,
            'is_active' => true,
        ]);
        $consultant->save();

        $clientUser = (new User)->forceFill([
            'name' => 'External Client',
            'email' => 'portal-user@client.co.uk',
            'password' => Hash::make('ClientPass2027!'),
            'role' => User::ROLE_CLIENT,
            'is_active' => true,
        ]);
        $clientUser->save();

        $this->actingAs($editor)->get('/admin/clients')->assertForbidden();
        $this->actingAs($clientUser)->get('/admin/clients')->assertForbidden();
        $this->actingAs($clientUser)->get('/admin')->assertForbidden();

        // Consultant can create & view client, but cannot archive/delete
        $this->actingAs($consultant)->post('/admin/clients', [
            'company_name' => 'Northbridge Legal LLP',
            'primary_email' => 'partners@northbridge.co.uk',
            'country_code' => 'GB',
            'currency' => 'GBP',
            'status' => 'active',
        ])->assertRedirect();

        $client = Client::where('company_name', 'Northbridge Legal LLP')->firstOrFail();
        $this->actingAs($consultant)->delete("/admin/clients/{$client->id}")->assertForbidden();
    }
}
