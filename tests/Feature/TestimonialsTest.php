<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Testimonial;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TestimonialsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_only_verified_and_published_testimonials_appear_publicly(): void
    {
        Storage::fake('public');
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        // 1. Published but UNVERIFIED testimonial must NOT appear publicly
        $this->actingAs($admin)->post('/admin/testimonials', [
            'client_name' => 'Unverified Client',
            'client_designation' => 'Director',
            'company_name' => 'Hidden Corp',
            'content' => 'This quote is published but has not been verified yet.',
            'rating' => 5,
            'is_verified' => false,
            'is_featured' => true,
            'status' => 'published',
            'sort_order' => 1,
        ])->assertRedirect();

        // 2. Verified but DRAFT testimonial must NOT appear publicly
        $this->actingAs($admin)->post('/admin/testimonials', [
            'client_name' => 'Draft Client',
            'client_designation' => 'CEO',
            'company_name' => 'Draft Ltd',
            'content' => 'This quote is verified but still sitting in draft status.',
            'rating' => 5,
            'is_verified' => true,
            'is_featured' => true,
            'status' => 'draft',
            'sort_order' => 2,
        ])->assertRedirect();

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Home')
                ->has('testimonials', 0)
            );

        // 3. Verified AND Published testimonial with WebP avatar DOES appear publicly
        $this->actingAs($admin)->post('/admin/testimonials', [
            'client_name' => 'Hannah Mercer',
            'client_designation' => 'Operations Director',
            'company_name' => 'Mercer Logistics UK',
            'content' => 'NDC audited our digital footprint and consolidated three vendors into one reliable partner.',
            'rating' => 5,
            'is_verified' => true,
            'is_featured' => true,
            'status' => 'published',
            'sort_order' => 1,
            'avatar' => UploadedFile::fake()->image('hannah.jpg', 500, 500),
        ])->assertRedirect();

        $approved = Testimonial::where('client_name', 'Hannah Mercer')->firstOrFail();
        $this->assertStringEndsWith('.webp', (string) $approved->avatar_path);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Home')
                ->has('testimonials', 1)
                ->where('testimonials.0.client_name', 'Hannah Mercer')
                ->where('testimonials.0.company_name', 'Mercer Logistics UK')
            );

        // Archive hides it immediately; restore brings it back
        $this->actingAs($admin)->delete("/admin/testimonials/{$approved->id}")->assertRedirect();
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('testimonials', 0));

        $this->actingAs($admin)->post("/admin/testimonials/{$approved->id}/restore")->assertRedirect();
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('testimonials', 1)
                ->where('testimonials.0.client_name', 'Hannah Mercer')
            );

        $this->assertTrue(AuditLog::where('action', 'testimonial.created')->exists());
        $this->assertTrue(AuditLog::where('action', 'testimonial.deleted')->exists());
        $this->assertTrue(AuditLog::where('action', 'testimonial.restored')->exists());
    }

    public function test_consultant_forbidden_and_svg_avatar_rejected(): void
    {
        Storage::fake('public');

        $consultant = (new User)->forceFill([
            'name' => 'Consultant',
            'email' => 't-consultant@ndc-agency.co.uk',
            'password' => Hash::make('ConsultPass2027!'),
            'role' => User::ROLE_CONSULTANT,
            'is_active' => true,
        ]);
        $consultant->save();

        $this->actingAs($consultant)->get('/admin/testimonials')->assertForbidden();

        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $svg = UploadedFile::fake()->createWithContent('bad.svg', '<svg onload="alert(1)"></svg>');

        $this->actingAs($admin)->post('/admin/testimonials', [
            'client_name' => 'SVG Probe',
            'client_designation' => 'CTO',
            'company_name' => 'Test Co',
            'content' => 'Testing strict SVG upload blocking on testimonial avatars.',
            'is_verified' => true,
            'status' => 'published',
            'sort_order' => 1,
            'avatar' => $svg,
        ])->assertSessionHasErrors('avatar');
    }
}
