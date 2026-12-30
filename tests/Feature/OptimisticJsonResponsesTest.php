<?php

namespace Tests\Feature;

use App\Models\CaseStudy;
use App\Models\ConsultationRequest;
use App\Models\Faq;
use App\Models\Testimonial;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class OptimisticJsonResponsesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_lead_status_trash_restore_return_json_and_enforce_validation_and_rbac(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $editor = (new User)->forceFill([
            'name' => 'Editor',
            'email' => 'opt-editor@ndc-agency.co.uk',
            'password' => Hash::make('EditorPass2027!'),
            'role' => User::ROLE_EDITOR,
            'is_active' => true,
        ]);
        $editor->save();

        $lead = ConsultationRequest::create([
            'reference_code' => 'NDC-2026-OPT1',
            'full_name' => 'Morgan Reed',
            'email' => 'morgan@reed.co.uk',
            'company_name' => 'Reed Partners',
            'business_stage' => 'Established SME',
            'selected_disciplines' => ['Strategic Business Consultancy'],
            'budget_tier' => '£7,500 – £20,000',
            'timeline' => 'Within 30 days',
            'brief' => 'Optimistic status toggle and rollback verification brief.',
            'preferred_channel' => 'email',
            'status' => 'new',
        ]);

        // 1. Valid JSON status update
        $this->actingAs($admin)
            ->patchJson("/admin/leads/{$lead->id}", ['status' => 'qualified', 'consultant_notes' => 'Qualified call'])
            ->assertOk()
            ->assertJsonPath('lead.status', 'qualified')
            ->assertJsonPath('lead.consultant_notes', 'Qualified call');

        // 2. Invalid status triggers 422 JSON (triggers UI rollback)
        $this->actingAs($admin)
            ->patchJson("/admin/leads/{$lead->id}", ['status' => 'invalid_status'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        // 3. Unauthorized editor receives 403 JSON (triggers UI rollback)
        $this->actingAs($editor)
            ->patchJson("/admin/leads/{$lead->id}", ['status' => 'won'])
            ->assertForbidden();

        // 4. Soft-delete and restore return JSON cleanly
        $this->actingAs($admin)
            ->deleteJson("/admin/leads/{$lead->id}")
            ->assertOk()
            ->assertJsonPath('id', $lead->id);
        $this->assertSoftDeleted('consultation_requests', ['id' => $lead->id]);

        $this->actingAs($admin)
            ->postJson("/admin/leads/{$lead->id}/restore")
            ->assertOk()
            ->assertJsonPath('lead.id', $lead->id);
        $this->assertNotSoftDeleted('consultation_requests', ['id' => $lead->id]);
    }

    public function test_faq_testimonial_case_study_and_user_toggles_support_json_and_safeguards(): void
    {
        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();

        // FAQ publish toggle + delete JSON
        $faq = Faq::firstOrFail();
        $this->actingAs($admin)
            ->patchJson("/admin/faqs/{$faq->id}", [
                'category' => $faq->category,
                'question' => $faq->question,
                'answer' => $faq->answer,
                'sort_order' => $faq->sort_order,
                'is_published' => false,
            ])
            ->assertOk()
            ->assertJsonPath('faq.is_published', false);

        $this->actingAs($admin)
            ->deleteJson("/admin/faqs/{$faq->id}")
            ->assertOk()
            ->assertJsonPath('id', $faq->id);

        // Testimonial verified/published toggle + archive + restore JSON
        $testimonial = Testimonial::create([
            'client_name' => 'Claire Bennett',
            'client_designation' => 'Director',
            'company_name' => 'Bennett Consulting',
            'content' => 'Delivered unified consultancy, brand, and engineering work seamlessly.',
            'rating' => 5,
            'is_verified' => false,
            'is_featured' => false,
            'status' => 'draft',
            'sort_order' => 1,
        ]);

        $this->actingAs($admin)
            ->postJson("/admin/testimonials/{$testimonial->id}", [
                'client_name' => $testimonial->client_name,
                'client_designation' => $testimonial->client_designation,
                'company_name' => $testimonial->company_name,
                'content' => $testimonial->content,
                'rating' => 5,
                'is_verified' => true,
                'is_featured' => false,
                'status' => 'published',
                'sort_order' => 1,
            ])
            ->assertOk()
            ->assertJsonPath('testimonial.status', 'published')
            ->assertJsonPath('testimonial.is_verified', true);

        $this->actingAs($admin)
            ->deleteJson("/admin/testimonials/{$testimonial->id}")
            ->assertOk()
            ->assertJsonPath('id', $testimonial->id);

        $this->actingAs($admin)
            ->postJson("/admin/testimonials/{$testimonial->id}/restore")
            ->assertOk()
            ->assertJsonPath('testimonial.id', $testimonial->id);

        // Case Study featured/published toggle + archive + restore JSON (preserving metrics)
        $cs = CaseStudy::firstOrFail();
        $origMetrics = $cs->metrics;
        $this->actingAs($admin)
            ->postJson("/admin/work/{$cs->id}", [
                'title' => $cs->title,
                'slug' => $cs->slug,
                'client_sector' => $cs->client_sector,
                'category' => $cs->category,
                'disciplines' => $cs->disciplines,
                'summary' => $cs->summary,
                'challenge' => $cs->challenge,
                'diagnosis' => $cs->diagnosis,
                'execution' => $cs->execution,
                'is_featured' => ! $cs->is_featured,
                'is_published' => false,
                'sort_order' => $cs->sort_order,
            ])
            ->assertOk()
            ->assertJsonPath('caseStudy.is_published', false)
            ->assertJsonPath('caseStudy.is_featured', ! $cs->is_featured);

        $this->assertSame($origMetrics, $cs->fresh()->metrics);

        $this->actingAs($admin)
            ->deleteJson("/admin/work/{$cs->id}")
            ->assertOk()
            ->assertJsonPath('id', $cs->id);

        $this->actingAs($admin)
            ->postJson("/admin/work/{$cs->id}/restore")
            ->assertOk()
            ->assertJsonPath('caseStudy.id', $cs->id);

        // User status toggle: last Super Admin returns 422 JSON; staff toggles return 200 JSON
        $this->actingAs($admin)
            ->patchJson("/admin/users/{$admin->id}/status")
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        $staff = (new User)->forceFill([
            'name' => 'Optimistic Staff',
            'email' => 'opt-staff@ndc-agency.co.uk',
            'password' => Hash::make('StaffPass2027!'),
            'role' => User::ROLE_CONSULTANT,
            'is_active' => true,
        ]);
        $staff->save();

        $this->actingAs($admin)
            ->patchJson("/admin/users/{$staff->id}/status")
            ->assertOk()
            ->assertJsonPath('user.is_active', false);

        $this->actingAs($admin)
            ->patchJson("/admin/users/{$staff->id}/status")
            ->assertOk()
            ->assertJsonPath('user.is_active', true);
    }
}
