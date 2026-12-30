<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\User;
use App\Notifications\AdminResetPasswordNotification;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password as PasswordBroker;
use Tests\TestCase;

class AdminManagementAndRecoveryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    private function createStaff(string $email, string $role, bool $isActive = true, string $password = 'StrongStaff2027!'): User
    {
        $user = (new User)->forceFill([
            'name' => ucfirst($role).' User',
            'email' => $email,
            'password' => Hash::make($password),
            'role' => $role,
            'is_active' => $isActive,
            'email_verified_at' => now(),
        ]);
        $user->save();

        return $user;
    }

    public function test_password_recovery_request_prevents_enumeration_and_never_logs_tokens(): void
    {
        Notification::fake();

        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $inactive = $this->createStaff('inactive@ndc-agency.co.uk', User::ROLE_CONSULTANT, false);

        // 1. Active admin triggers branded notification and neutral message
        $this->get('/admin/forgot-password')->assertOk();

        $activeResp = $this->from('/admin/forgot-password')->post('/admin/forgot-password', [
            'email' => $admin->email,
        ]);
        $activeResp->assertRedirect('/admin/forgot-password');
        $activeFlash = $activeResp->getSession()->get('success');
        $this->assertNotEmpty($activeFlash);

        Notification::assertSentTo($admin, AdminResetPasswordNotification::class);

        // 2. Non-existent email returns identical neutral message and sends nothing
        $unknownResp = $this->from('/admin/forgot-password')->post('/admin/forgot-password', [
            'email' => 'nobody@ndc-agency.co.uk',
        ]);
        $unknownResp->assertRedirect('/admin/forgot-password');
        $this->assertSame($activeFlash, $unknownResp->getSession()->get('success'));

        // 3. Inactive account returns identical neutral message and sends nothing
        $inactiveResp = $this->from('/admin/forgot-password')->post('/admin/forgot-password', [
            'email' => $inactive->email,
        ]);
        $inactiveResp->assertRedirect('/admin/forgot-password');
        $this->assertSame($activeFlash, $inactiveResp->getSession()->get('success'));
        Notification::assertNotSentTo($inactive, AdminResetPasswordNotification::class);

        // 4. Audit log recorded without exposing reset tokens
        $log = AuditLog::where('action', 'auth.password_reset_requested')->firstOrFail();
        $this->assertArrayNotHasKey('token', $log->changes ?? []);
    }

    public function test_valid_expired_and_invalid_password_reset_tokens_are_handled_securely(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $admin->forceFill(['remember_token' => 'pre-reset-remember-token'])->save();

        // Generate native token via Laravel Password Broker
        $token = PasswordBroker::broker()->createToken($admin);

        $this->get("/admin/reset-password/{$token}?email=".urlencode($admin->email))->assertOk();

        // 1. Weak password rejected
        $this->from("/admin/reset-password/{$token}")->post('/admin/reset-password', [
            'token' => $token,
            'email' => $admin->email,
            'password' => 'weakpass',
            'password_confirmation' => 'weakpass',
        ])->assertSessionHasErrors('password');

        // 2. Invalid token rejected
        $this->from('/admin/reset-password/bad-token')->post('/admin/reset-password', [
            'token' => 'bad-token-value',
            'email' => $admin->email,
            'password' => 'RecoveredExec2027!',
            'password_confirmation' => 'RecoveredExec2027!',
        ])->assertSessionHasErrors('email');

        // 3. Valid token resets password, rotates remember_token, records audit log without token
        $this->from("/admin/reset-password/{$token}")->post('/admin/reset-password', [
            'token' => $token,
            'email' => $admin->email,
            'password' => 'RecoveredExec2027!',
            'password_confirmation' => 'RecoveredExec2027!',
        ])->assertRedirect('/admin/login')->assertSessionHas('success');

        $admin->refresh();
        $this->assertTrue(Hash::check('RecoveredExec2027!', $admin->password));
        $this->assertNotSame('pre-reset-remember-token', $admin->remember_token);

        $resetLog = AuditLog::where('action', 'auth.password_reset_completed')->firstOrFail();
        $this->assertStringNotContainsString($token, json_encode($resetLog->changes ?? []));

        // 4. Token cannot be reused
        $this->from("/admin/reset-password/{$token}")->post('/admin/reset-password', [
            'token' => $token,
            'email' => $admin->email,
            'password' => 'AnotherStrong2028!',
            'password_confirmation' => 'AnotherStrong2028!',
        ])->assertSessionHasErrors('email');

        // 5. Expired token (older than 60 minutes) rejected
        $expiredToken = PasswordBroker::broker()->createToken($admin);
        DB::table('password_reset_tokens')
            ->where('email', $admin->email)
            ->update(['created_at' => now()->subMinutes(75)]);

        $this->from("/admin/reset-password/{$expiredToken}")->post('/admin/reset-password', [
            'token' => $expiredToken,
            'email' => $admin->email,
            'password' => 'ExpiredTry2028!',
            'password_confirmation' => 'ExpiredTry2028!',
        ])->assertSessionHasErrors('email');
    }

    public function test_team_management_enforces_super_admin_only_authorization_and_mass_assignment_guard(): void
    {
        $consultant = $this->createStaff('c@ndc-agency.co.uk', User::ROLE_CONSULTANT);
        $editor = $this->createStaff('e@ndc-agency.co.uk', User::ROLE_EDITOR);

        // Guest redirected
        $this->get('/admin/users')->assertRedirect('/admin/login');

        // Consultant and Editor strictly forbidden on every /admin/users endpoint
        foreach ([$consultant, $editor] as $staff) {
            $this->actingAs($staff)->get('/admin/users')->assertForbidden();
            $this->actingAs($staff)->post('/admin/users', [
                'name' => 'Rogue Admin',
                'email' => 'rogue@ndc-agency.co.uk',
                'role' => User::ROLE_SUPER_ADMIN,
                'is_active' => true,
                'password' => 'RogueAdmin2027!',
                'password_confirmation' => 'RogueAdmin2027!',
            ])->assertForbidden();
            $this->actingAs($staff)->patch("/admin/users/{$consultant->id}/status")->assertForbidden();
            $this->actingAs($staff)->patch("/admin/users/{$consultant->id}/password", [
                'password' => 'HijackPass2027!',
                'password_confirmation' => 'HijackPass2027!',
            ])->assertForbidden();
        }

        // Mass-assignment immunity: role and is_active must NOT be mass-assignable on User::create
        $massAttempt = User::create([
            'name' => 'Mass Test',
            'email' => 'mass-test@ndc-agency.co.uk',
            'password' => Hash::make('MassTest2027!'),
            'role' => User::ROLE_SUPER_ADMIN,
            'is_active' => false,
        ]);
        $massAttempt->refresh();
        $this->assertSame(User::ROLE_EDITOR, $massAttempt->role);
        $this->assertTrue($massAttempt->is_active);
    }

    public function test_super_admin_team_lifecycle_protects_self_and_last_super_admin_and_logs_all_actions(): void
    {
        Notification::fake();

        $superAdmin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        // 1. Index never leaks password hashes
        $indexResp = $this->actingAs($superAdmin)->get('/admin/users');
        $indexResp->assertOk();
        $this->assertStringNotContainsString($superAdmin->password, $indexResp->getContent());

        // 2. Self-deactivation blocked via toggleStatus and update
        $this->actingAs($superAdmin)
            ->from('/admin/users')
            ->patch("/admin/users/{$superAdmin->id}/status")
            ->assertSessionHasErrors('status');

        $this->actingAs($superAdmin)
            ->from('/admin/users')
            ->patch("/admin/users/{$superAdmin->id}", [
                'name' => $superAdmin->name,
                'email' => $superAdmin->email,
                'role' => User::ROLE_SUPER_ADMIN,
                'is_active' => false,
            ])
            ->assertSessionHasErrors('is_active');

        // 3. Last active super_admin demotion blocked
        $this->actingAs($superAdmin)
            ->from('/admin/users')
            ->patch("/admin/users/{$superAdmin->id}", [
                'name' => $superAdmin->name,
                'email' => $superAdmin->email,
                'role' => User::ROLE_CONSULTANT,
                'is_active' => true,
            ])
            ->assertSessionHasErrors('role');

        // 4. Create new Consultant & second Super Admin
        $this->actingAs($superAdmin)->post('/admin/users', [
            'name' => 'Clara Vance',
            'email' => 'clara@ndc-agency.co.uk',
            'role' => User::ROLE_CONSULTANT,
            'is_active' => true,
            'password' => 'ClaraStrong2027!',
            'password_confirmation' => 'ClaraStrong2027!',
        ])->assertRedirect();

        $clara = User::where('email', 'clara@ndc-agency.co.uk')->firstOrFail();
        $this->assertSame(User::ROLE_CONSULTANT, $clara->role);

        // Search & role filter work cleanly
        $this->actingAs($superAdmin)
            ->get('/admin/users?search=clara&role=consultant&status=active')
            ->assertOk()
            ->assertSee('Clara Vance', false);

        // 5. Promote Clara to Super Admin, then deactivate & reactivate Clara
        $this->actingAs($superAdmin)->patch("/admin/users/{$clara->id}", [
            'name' => 'Clara Vance',
            'email' => 'clara@ndc-agency.co.uk',
            'role' => User::ROLE_SUPER_ADMIN,
            'is_active' => true,
        ])->assertRedirect();

        $clara->refresh();
        $this->assertSame(User::ROLE_SUPER_ADMIN, $clara->role);

        // Deactivate Clara (safe because primary superAdmin is still active)
        $this->actingAs($superAdmin)->patch("/admin/users/{$clara->id}/status")->assertRedirect();
        $clara->refresh();
        $this->assertFalse($clara->is_active);

        // Deactivated Clara is immediately kicked out if trying to access /admin
        $this->actingAs($clara)->get('/admin')->assertRedirect('/admin/login');

        // Reactivate Clara
        $this->actingAs($superAdmin)->patch("/admin/users/{$clara->id}/status")->assertRedirect();
        $clara->refresh();
        $this->assertTrue($clara->is_active);

        // 6. Admin-initiated direct password reset + recovery email dispatch
        $this->actingAs($superAdmin)->patch("/admin/users/{$clara->id}/password", [
            'password' => 'AdminReset2027!',
            'password_confirmation' => 'AdminReset2027!',
        ])->assertRedirect();

        $clara->refresh();
        $this->assertTrue(Hash::check('AdminReset2027!', $clara->password));

        $this->actingAs($superAdmin)->post("/admin/users/{$clara->id}/send-reset-link")->assertRedirect();
        Notification::assertSentTo($clara, AdminResetPasswordNotification::class);

        // 7. Verify all key team management actions are captured in immutable AuditLog
        $actions = AuditLog::pluck('action')->all();
        $this->assertContains('team.user_created', $actions);
        $this->assertContains('team.user_updated', $actions);
        $this->assertContains('team.user_deactivated', $actions);
        $this->assertContains('team.user_activated', $actions);
        $this->assertContains('team.password_reset', $actions);
        $this->assertContains('team.reset_link_sent', $actions);
    }
}
