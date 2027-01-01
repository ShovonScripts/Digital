<?php

namespace Tests\Feature;

use App\Console\Commands\BackupPlatformCommand;
use App\Mail\NewsletterConfirmMail;
use App\Models\CaseStudy;
use App\Models\Client;
use App\Models\ConsultationRequest;
use App\Models\NewsletterSubscriber;
use App\Models\Post;
use App\Models\Proposal;
use App\Models\ProposalItem;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\PublicContentCache;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ModernPlatformFeaturesTest extends TestCase
{
    use RefreshDatabase;

    private User $superAdmin;

    private User $editor;

    private User $consultant;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        $this->superAdmin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $this->editor = User::factory()->create(['role' => User::ROLE_EDITOR, 'is_active' => true]);
        $this->consultant = User::factory()->create(['role' => User::ROLE_CONSULTANT, 'is_active' => true]);
        PublicContentCache::clear();
    }

    public function test_ga4_script_is_blocked_until_gdpr_cookie_consent_is_accepted(): void
    {
        SiteSetting::updateOrCreate(['key' => 'ga4_measurement_id'], ['value' => 'G-TEST123456', 'group' => 'seo']);
        PublicContentCache::clear();

        $noConsent = $this->get('/')->assertOk()->getContent();
        $this->assertStringNotContainsString('googletagmanager.com/gtag/js', (string) $noConsent);

        $rejected = $this->withCookie('ndc_cookie_consent', 'rejected')->get('/')->assertOk()->getContent();
        $this->assertStringNotContainsString('googletagmanager.com/gtag/js', (string) $rejected);

        $accepted = $this->withCookie('ndc_cookie_consent', 'accepted')->get('/')->assertOk()->getContent();
        $this->assertStringContainsString('googletagmanager.com/gtag/js?id=G-TEST123456', (string) $accepted);
    }

    public function test_client_proposal_portal_acceptance_pdf_and_stripe_link(): void
    {
        $client = Client::create([
            'client_code' => 'CL-9001',
            'company_name' => 'Beacon Corp',
            'primary_email' => 'ops@beacon.co.uk',
            'currency' => 'GBP',
            'status' => 'active',
        ]);

        $proposal = Proposal::create([
            'proposal_number' => 'PROP-2027-0001',
            'version' => 1,
            'client_id' => $client->id,
            'created_by' => $this->superAdmin->id,
            'title' => 'Growth Platform Build',
            'currency' => 'GBP',
            'subtotal_minor' => 500000,
            'discount_minor' => 0,
            'tax_rate' => 20,
            'tax_minor' => 100000,
            'total_minor' => 600000,
            'status' => Proposal::STATUS_SENT,
            'sent_at' => now(),
            'valid_until' => now()->addDays(14)->toDateString(),
        ]);

        ProposalItem::create([
            'proposal_id' => $proposal->id,
            'title' => 'Web Platform',
            'quantity' => 1,
            'unit_price_minor' => 500000,
            'line_total_minor' => 500000,
            'sort_order' => 1,
        ]);

        // Generate share link & attach Stripe link
        $this->actingAs($this->consultant)
            ->post("/admin/proposals/{$proposal->id}/share-link")
            ->assertRedirect();

        $this->actingAs($this->consultant)
            ->patch("/admin/proposals/{$proposal->id}/payment-link", [
                'stripe_payment_url' => 'https://buy.stripe.com/test_abc123',
            ])
            ->assertRedirect();

        $proposal->refresh();
        $this->assertTrue($proposal->share_enabled);
        $this->assertSame('https://buy.stripe.com/test_abc123', $proposal->stripe_payment_url);

        $token = $proposal->decryptedShareToken();
        $this->assertNotNull($token);

        // Client visits link -> marked viewed
        $this->get("/p/{$token}")
            ->assertOk()
            ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
            ->assertInertia(fn (Assert $page) => $page
                ->component('ProposalClientView')
                ->where('proposal.stripe_payment_url', 'https://buy.stripe.com/test_abc123')
            );

        $this->assertSame(Proposal::STATUS_VIEWED, $proposal->fresh()->status);

        // Direct PDF download works via Dompdf
        $pdfRes = $this->get("/p/{$token}/pdf")->assertOk();
        $this->assertSame('application/pdf', $pdfRes->headers->get('Content-Type'));
        $this->assertStringStartsWith('%PDF-', (string) $pdfRes->getContent());

        // Client accepts proposal electronically
        $this->post("/p/{$token}/respond", [
            'decision' => 'accepted',
            'accepted_by_name' => 'Oliver Grant',
            'confirm_terms' => '1',
        ])->assertRedirect();

        $fresh = $proposal->fresh();
        $this->assertSame(Proposal::STATUS_ACCEPTED, $fresh->status);
        $this->assertSame('Oliver Grant', $fresh->accepted_by_name);
        $this->assertNotNull($fresh->accepted_at);

        // Revoking link blocks further public access
        $this->actingAs($this->consultant)
            ->delete("/admin/proposals/{$proposal->id}/share-link")
            ->assertRedirect();

        $this->get("/p/{$token}")->assertNotFound();
    }

    public function test_signed_draft_preview_links_require_valid_signature(): void
    {
        $post = Post::create([
            'title' => 'Unpublished Executive Draft',
            'slug' => 'unpublished-executive-draft',
            'excerpt' => 'Private summary.',
            'content' => 'Full draft body with enough words to pass validation requirements cleanly.',
            'author_id' => $this->superAdmin->id,
            'status' => 'draft',
            'reading_time_minutes' => 1,
        ]);

        // Public route 404s
        $this->get('/insights/unpublished-executive-draft')->assertNotFound();

        // Unsigned preview rejected
        $this->get("/preview/insights/{$post->id}")->assertForbidden();

        // Valid signed link renders preview with noindex
        $signedUrl = URL::temporarySignedRoute('preview.post', now()->addHour(), ['post' => $post->id]);
        $this->get($signedUrl)
            ->assertOk()
            ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
            ->assertInertia(fn (Assert $page) => $page
                ->component('InsightShow')
                ->where('isPreview', true)
            );
    }

    public function test_newsletter_double_opt_in_unsubscribe_and_admin_export(): void
    {
        Mail::fake();

        $this->post('/newsletter/subscribe', [
            'email' => 'director@acme.co.uk',
            'source_path' => '/insights',
        ])->assertRedirect();

        $sub = NewsletterSubscriber::where('email', 'director@acme.co.uk')->firstOrFail();
        $this->assertSame(NewsletterSubscriber::STATUS_PENDING, $sub->status);

        Mail::assertQueued(NewsletterConfirmMail::class, 1);

        // Extract confirm & unsubscribe tokens from queued mailable content
        $queuedMail = null;
        Mail::assertQueued(NewsletterConfirmMail::class, function ($mail) use (&$queuedMail) {
            $queuedMail = $mail;

            return true;
        });

        $viewData = $queuedMail->content()->with;
        $confirmPath = parse_url($viewData['confirmUrl'], PHP_URL_PATH);
        $unsubPath = parse_url($viewData['unsubscribeUrl'], PHP_URL_PATH);

        $this->get($confirmPath)->assertRedirect('/insights');
        $this->assertSame(NewsletterSubscriber::STATUS_SUBSCRIBED, $sub->fresh()->status);

        // Admin RBAC: consultant forbidden, editor allowed
        $this->actingAs($this->consultant)->get('/admin/newsletter')->assertForbidden();
        $this->actingAs($this->editor)->get('/admin/newsletter')->assertOk();
        $this->actingAs($this->editor)->get('/admin/newsletter/export?status=subscribed')->assertOk();

        // One-click unsubscribe works
        $this->get($unsubPath)->assertRedirect('/insights');
        $this->assertSame(NewsletterSubscriber::STATUS_UNSUBSCRIBED, $sub->fresh()->status);
    }

    public function test_media_library_protects_in_use_images_and_deletes_unused(): void
    {
        Storage::fake('public');

        $this->actingAs($this->consultant)->get('/admin/media')->assertForbidden();

        // Upload unused asset via library
        $unusedFile = UploadedFile::fake()->image('unused.png', 600, 400);
        $this->actingAs($this->editor)
            ->post('/admin/media', ['file' => $unusedFile])
            ->assertRedirect();

        $uploaded = Storage::disk('public')->allFiles('uploads/library');
        $primary = collect($uploaded)->first(fn ($f) => ! str_contains($f, '-480w.webp') && ! str_contains($f, '-800w.webp'));
        $this->assertNotNull($primary);

        // Reference it in a case study -> deletion must be blocked
        $cs = CaseStudy::create([
            'slug' => 'ref-case',
            'title' => 'Ref Case',
            'client_sector' => 'Tech',
            'category' => 'consultancy',
            'disciplines' => ['Strategy'],
            'summary' => 'Summary',
            'challenge' => 'Challenge',
            'diagnosis' => 'Diagnosis',
            'execution' => 'Execution',
            'metrics' => [],
            'thumbnail_path' => '/storage/'.$primary,
            'is_published' => true,
        ]);

        $this->actingAs($this->editor)
            ->delete('/admin/media', ['path' => $primary])
            ->assertSessionHas('error');

        // Unreference -> deletion succeeds
        $cs->update(['thumbnail_path' => '/images/ndc/work-brand-system.webp']);
        $cs->forceDelete();

        $this->actingAs($this->editor)
            ->delete('/admin/media', ['path' => $primary])
            ->assertSessionHas('success');

        $this->assertFalse(Storage::disk('public')->exists($primary));
    }

    public function test_backup_system_and_queue_monitor_rbac_and_execution(): void
    {
        $this->actingAs($this->editor)->get('/admin/backups')->assertForbidden();
        $this->actingAs($this->editor)->get('/admin/jobs')->assertForbidden();

        $this->actingAs($this->superAdmin)->get('/admin/jobs')->assertOk();

        $exit = Artisan::call('ops:backup', ['--keep' => 5]);
        $this->assertSame(0, $exit);

        $dir = storage_path(BackupPlatformCommand::BACKUP_DIR);
        $files = collect(File::files($dir))->filter(fn ($f) => preg_match('/^ndc-backup-\d{8}-\d{6}\.zip$/', $f->getFilename()) === 1)->values();
        $this->assertNotEmpty($files);

        $latest = $files->sortByDesc(fn ($f) => $f->getFilename())->first()->getFilename();
        $this->actingAs($this->superAdmin)
            ->get("/admin/backups/{$latest}/download")
            ->assertOk()
            ->assertHeader('X-Robots-Tag', 'noindex, nofollow');

        // Path traversal attempt blocked
        $this->actingAs($this->superAdmin)
            ->delete('/admin/backups/..%2F..%2F.env')
            ->assertNotFound();

        // Cleanup created test backup archive
        $this->actingAs($this->superAdmin)
            ->delete("/admin/backups/{$latest}")
            ->assertRedirect();
    }

    public function test_admin_command_palette_search_and_notifications_respect_rbac(): void
    {
        ConsultationRequest::create([
            'reference_code' => 'NDC-TEST-99',
            'full_name' => 'Test Buyer',
            'email' => 'buyer@secretclient.co.uk',
            'company_name' => 'SecretClient Ltd',
            'business_stage' => 'Growing SMB',
            'selected_disciplines' => ['Strategy'],
            'budget_tier' => '£7,500 – £20,000',
            'timeline' => 'Within 30 days',
            'brief' => 'Need confidential strategic audit across all channels.',
            'preferred_channel' => 'email',
            'status' => 'new',
        ]);

        // Editor must NOT see confidential leads in quick-search or notification summary
        $this->actingAs($this->editor)
            ->getJson('/admin/quick-search?q=SecretClient')
            ->assertOk()
            ->assertJson(['results' => []]);

        $this->actingAs($this->editor)
            ->getJson('/admin/notifications-summary')
            ->assertOk()
            ->assertJsonPath('counts.new_leads', 0);

        // Super Admin sees lead in both
        $this->actingAs($this->superAdmin)
            ->getJson('/admin/quick-search?q=SecretClient')
            ->assertOk()
            ->assertJsonFragment(['title' => 'SecretClient Ltd']);

        $this->actingAs($this->superAdmin)
            ->getJson('/admin/notifications-summary')
            ->assertOk()
            ->assertJsonPath('counts.new_leads', 1);
    }
}
