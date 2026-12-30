<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Post;
use App\Models\Proposal;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthSessionSecurityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_session_cookie_attributes_and_production_defaults(): void
    {
        $this->assertTrue((bool) config('session.http_only'));
        $this->assertSame('lax', config('session.same_site'));
        $this->assertSame(120, config('session.lifetime'));
        $this->assertSame(60, config('auth.passwords.users.expire'));

        $response = $this->get('/admin/login');
        $response->assertOk();
        $cookies = $response->headers->getCookies();
        $sessionCookie = collect($cookies)->first(fn ($c) => str_ends_with($c->getName(), '_session'));
        $xsrfCookie = collect($cookies)->first(fn ($c) => $c->getName() === 'XSRF-TOKEN');

        $this->assertNotNull($sessionCookie);
        $this->assertTrue($sessionCookie->isHttpOnly());
        $this->assertSame('lax', strtolower((string) $sessionCookie->getSameSite()));

        $this->assertNotNull($xsrfCookie);
        $this->assertSame('lax', strtolower((string) $xsrfCookie->getSameSite()));

        // Verify config/session.php enables secure & encrypt when APP_ENV=production and unset
        $keys = ['APP_ENV', 'SESSION_SECURE_COOKIE', 'SESSION_ENCRYPT'];
        $origPutenv = [];
        $origEnv = [];
        $origServer = [];
        foreach ($keys as $key) {
            $origPutenv[$key] = getenv($key);
            $origEnv[$key] = array_key_exists($key, $_ENV) ? [true, $_ENV[$key]] : [false, null];
            $origServer[$key] = array_key_exists($key, $_SERVER) ? [true, $_SERVER[$key]] : [false, null];
        }
        try {
            putenv('APP_ENV=production');
            $_ENV['APP_ENV'] = 'production';
            $_SERVER['APP_ENV'] = 'production';
            putenv('SESSION_SECURE_COOKIE');
            putenv('SESSION_ENCRYPT');
            unset(
                $_ENV['SESSION_SECURE_COOKIE'],
                $_ENV['SESSION_ENCRYPT'],
                $_SERVER['SESSION_SECURE_COOKIE'],
                $_SERVER['SESSION_ENCRYPT']
            );

            $prodSession = require config_path('session.php');
            $this->assertTrue($prodSession['secure']);
            $this->assertTrue($prodSession['encrypt']);
        } finally {
            foreach ($keys as $key) {
                $origPutenv[$key] === false ? putenv($key) : putenv("{$key}={$origPutenv[$key]}");
                if ($origEnv[$key][0]) {
                    $_ENV[$key] = $origEnv[$key][1];
                } else {
                    unset($_ENV[$key]);
                }
                if ($origServer[$key][0]) {
                    $_SERVER[$key] = $origServer[$key][1];
                } else {
                    unset($_SERVER[$key]);
                }
            }
        }
    }

    public function test_session_fixation_prevention_logout_rotation_and_no_secret_exposure(): void
    {
        $this->get('/admin/login')->assertOk();
        $preLoginSessionId = session()->getId();
        $preLoginToken = session()->token();

        $loginResp = $this->post('/admin/login', [
            'email' => '  ADMIN@NDC-AGENCY.CO.UK  ',
            'password' => 'NdcExecutive!2026',
        ]);
        $loginResp->assertRedirect('/admin');
        $postLoginSessionId = session()->getId();
        $this->assertNotSame($preLoginSessionId, $postLoginSessionId);

        // Ensure shared auth.user never exposes password or remember_token
        $this->get('/admin')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('auth.user.id')
                ->has('auth.user.email')
                ->has('auth.user.role')
                ->missing('auth.user.password')
                ->missing('auth.user.remember_token')
            );

        // Logout invalidates session and rotates CSRF token
        $this->post('/admin/logout')->assertRedirect('/admin/login');
        $this->assertGuest();
        $this->assertNotSame($postLoginSessionId, session()->getId());
        $this->assertNotSame($preLoginToken, session()->token());
    }

    public function test_password_change_revokes_pending_reset_tokens_and_role_change_rotates_remember_token(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        DB::table('password_reset_tokens')->insert([
            'email' => $admin->email,
            'token' => Hash::make('pending-reset-token'),
            'created_at' => now(),
        ]);

        $this->actingAs($admin)->patch('/admin/account/password', [
            'current_password' => 'NdcExecutive!2026',
            'password' => 'RotatedSecure2027!',
            'password_confirmation' => 'RotatedSecure2027!',
        ])->assertRedirect();

        $this->assertSame(0, DB::table('password_reset_tokens')->where('email', $admin->email)->count());

        $staff = (new User)->forceFill([
            'name' => 'Role Target',
            'email' => 'roletarget@ndc-agency.co.uk',
            'password' => Hash::make('StaffPass2027!'),
            'role' => User::ROLE_CONSULTANT,
            'is_active' => true,
            'remember_token' => 'old-remember-token-value',
        ]);
        $staff->save();

        $this->actingAs($admin)->patch("/admin/users/{$staff->id}", [
            'name' => 'Role Target',
            'email' => $staff->email,
            'role' => User::ROLE_EDITOR,
            'is_active' => true,
        ])->assertRedirect();

        $this->assertNotSame('old-remember-token-value', $staff->fresh()->remember_token);
    }

    public function test_inactive_users_denied_by_client_proposal_and_post_policies(): void
    {
        $inactive = (new User)->forceFill([
            'name' => 'Suspended Admin',
            'email' => 'suspended-policy@ndc-agency.co.uk',
            'password' => Hash::make('ValidPass2027!'),
            'role' => User::ROLE_SUPER_ADMIN,
            'is_active' => false,
        ]);
        $inactive->save();

        $this->assertFalse(Gate::forUser($inactive)->allows('viewAny', Client::class));
        $this->assertFalse(Gate::forUser($inactive)->allows('viewAny', Proposal::class));
        $this->assertFalse(Gate::forUser($inactive)->allows('viewAny', Post::class));
    }
}
