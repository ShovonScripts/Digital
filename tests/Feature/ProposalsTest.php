<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Client;
use App\Models\Proposal;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ProposalsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_proposal_math_immutable_send_version_cloning_and_print_view(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        $client = Client::create([
            'client_code' => 'NDC-CL-0099',
            'company_name' => 'Kensington Wealth Advisory',
            'primary_email' => 'ops@kensington-wealth.co.uk',
            'country_code' => 'GB',
            'currency' => 'GBP',
            'status' => Client::STATUS_ACTIVE,
        ]);

        // 1. Create proposal: (2 * £1,500) + (1 * £2,000) = £5,000 - £500 discount = £4,500 + 20% VAT (£900) = £5,400
        $this->actingAs($admin)->post('/admin/proposals', [
            'client_id' => $client->id,
            'title' => 'Executive Rebrand & Platform Rebuild',
            'executive_summary' => 'Complete commercial repositioning and custom Laravel web platform.',
            'scope_markdown' => "## Deliverables\n- Brand Architecture\n- Laravel + React Platform",
            'currency' => 'GBP',
            'discount' => '500',
            'tax_rate' => '20',
            'valid_until' => now()->addDays(14)->toDateString(),
            'items' => [
                ['title' => 'Brand Identity Sprint', 'quantity' => 2, 'unit_price' => 1500],
                ['title' => 'Custom Platform Build', 'quantity' => 1, 'unit_price' => 2000],
            ],
        ])->assertRedirect();

        $proposal = Proposal::firstOrFail();
        $this->assertSame(500000, $proposal->subtotal_minor);
        $this->assertSame(50000, $proposal->discount_minor);
        $this->assertSame(90000, $proposal->tax_minor);
        $this->assertSame(540000, $proposal->total_minor);
        $this->assertSame(Proposal::STATUS_DRAFT, $proposal->status);

        // 2. Send locks snapshot -> subsequent edit attempt must be rejected
        $this->actingAs($admin)->post("/admin/proposals/{$proposal->id}/send")->assertRedirect();
        $proposal->refresh();
        $this->assertSame(Proposal::STATUS_SENT, $proposal->status);
        $this->assertNotNull($proposal->sent_at);

        $this->actingAs($admin)->patch("/admin/proposals/{$proposal->id}", [
            'title' => 'Tampered Sent Proposal',
            'currency' => 'GBP',
            'items' => [['title' => 'Cheap Hack', 'quantity' => 1, 'unit_price' => 1]],
        ])->assertSessionHasErrors('status');

        $this->assertSame(540000, $proposal->fresh()->total_minor);

        // 3. Clone as Version 2 -> editable draft with copied items
        $this->actingAs($admin)->post("/admin/proposals/{$proposal->id}/clone-version")->assertRedirect();
        $v2 = Proposal::where('version', 2)->firstOrFail();
        $this->assertSame(Proposal::STATUS_DRAFT, $v2->status);
        $this->assertSame(2, $v2->items()->count());
        $this->assertSame(540000, $v2->total_minor);

        // 4. Printable A4 view renders cleanly
        $this->actingAs($admin)
            ->get("/admin/proposals/{$proposal->id}/print")
            ->assertOk()
            ->assertSee('COMMERCIAL PROPOSAL', false)
            ->assertSee('£5,400.00', false)
            ->assertSee('15349586', false);

        $this->assertTrue(AuditLog::where('action', 'proposal.created')->exists());
        $this->assertTrue(AuditLog::where('action', 'proposal.sent')->exists());
        $this->assertTrue(AuditLog::where('action', 'proposal.version_cloned')->exists());
    }

    public function test_proposals_rbac_blocks_editor_and_readonly_finance_mutations(): void
    {
        $editor = (new User)->forceFill([
            'name' => 'Editor',
            'email' => 'prop-editor@ndc-agency.co.uk',
            'password' => Hash::make('EditorPass2027!'),
            'role' => User::ROLE_EDITOR,
            'is_active' => true,
        ]);
        $editor->save();

        $finance = (new User)->forceFill([
            'name' => 'Finance',
            'email' => 'prop-finance@ndc-agency.co.uk',
            'password' => Hash::make('FinancePass2027!'),
            'role' => User::ROLE_FINANCE,
            'is_active' => true,
        ]);
        $finance->save();

        $client = Client::create([
            'client_code' => 'NDC-CL-0100',
            'company_name' => 'Alder Group',
            'primary_email' => 'team@alder.co.uk',
            'country_code' => 'GB',
            'currency' => 'GBP',
            'status' => Client::STATUS_ACTIVE,
        ]);

        $this->actingAs($editor)->get('/admin/proposals')->assertForbidden();
        $this->actingAs($finance)->get('/admin/proposals')->assertOk();
        $this->actingAs($finance)->post('/admin/proposals', [
            'client_id' => $client->id,
            'title' => 'Unauthorized',
            'currency' => 'GBP',
            'items' => [['title' => 'Line', 'quantity' => 1, 'unit_price' => 100]],
        ])->assertForbidden();
    }
}
