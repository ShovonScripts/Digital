<?php

namespace Tests\Feature;

use App\Jobs\GenerateResponsiveImageVariantsJob;
use App\Mail\ConsultationConfirmationClientMail;
use App\Mail\ConsultationReceivedAdminMail;
use App\Models\User;
use App\Notifications\AdminResetPasswordNotification;
use App\Services\ImageOptimizer;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class QueueOffloadingTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_consultation_emails_and_password_resets_are_queued_with_retry_policies(): void
    {
        Mail::fake();
        Notification::fake();

        $this->post('/audit', [
            'selected_disciplines' => ['Strategic Business Consultancy'],
            'business_stage' => 'Established SME',
            'budget_tier' => '£7,500 – £20,000',
            'timeline' => 'Within 30 days',
            'brief' => 'Queue offloading verification brief for Strategy Audit emails.',
            'full_name' => 'Jordan Blake',
            'email' => 'jordan@blake-uk.co.uk',
            'company_name' => 'Blake Advisory Ltd',
            'preferred_channel' => 'email',
        ])->assertRedirect()->assertSessionHas('reference_code');

        Mail::assertQueued(ConsultationReceivedAdminMail::class, function (ConsultationReceivedAdminMail $mail) {
            return $mail instanceof ShouldQueue
                && $mail instanceof ShouldBeUnique
                && $mail->queue === 'emails'
                && $mail->tries === 3
                && $mail->timeout === 30
                && $mail->afterCommit === true
                && $mail->backoff() === [15, 60, 180]
                && $mail->hasTo('info@ndc-agency.co.uk');
        });

        Mail::assertQueued(ConsultationConfirmationClientMail::class, function (ConsultationConfirmationClientMail $mail) {
            return $mail instanceof ShouldQueue
                && $mail instanceof ShouldBeUnique
                && $mail->queue === 'emails'
                && $mail->tries === 3
                && $mail->timeout === 30
                && $mail->afterCommit === true
                && $mail->backoff() === [15, 60, 180]
                && $mail->hasTo('jordan@blake-uk.co.uk');
        });

        $admin = User::where('email', 'admin@ndc-agency.co.uk')->firstOrFail();
        $this->post('/admin/forgot-password', ['email' => $admin->email])
            ->assertRedirect()
            ->assertSessionHas('success');

        Notification::assertSentTo($admin, AdminResetPasswordNotification::class, function (AdminResetPasswordNotification $notif) {
            return $notif instanceof ShouldQueue
                && $notif->queue === 'emails'
                && $notif->tries === 3
                && $notif->timeout === 30
                && $notif->afterCommit === true
                && $notif->backoff() === [15, 60, 180];
        });
    }

    public function test_image_variant_generation_queues_uniquely_and_executes_idempotently(): void
    {
        Storage::fake('public');
        Queue::fake();

        $file = UploadedFile::fake()->image('hero-upload.png', 1200, 800);
        $url = ImageOptimizer::storeOptimized($file, 'uploads/work', deferVariants: true);
        $primaryRelative = Str::after($url, '/storage/');

        Storage::disk('public')->assertExists($primaryRelative);
        $base = substr($primaryRelative, 0, -5);
        Storage::disk('public')->assertMissing("{$base}-480w.webp");
        Storage::disk('public')->assertMissing("{$base}-800w.webp");

        Queue::assertPushedOn('media', GenerateResponsiveImageVariantsJob::class, function (GenerateResponsiveImageVariantsJob $job) use ($primaryRelative) {
            return $job instanceof ShouldBeUnique
                && $job->relativePath === $primaryRelative
                && $job->tries === 3
                && $job->timeout === 60
                && $job->afterCommit === true
                && $job->backoff() === [10, 30, 90];
        });

        // Execute job directly — generates both responsive variants
        (new GenerateResponsiveImageVariantsJob($primaryRelative, 80))->handle();
        Storage::disk('public')->assertExists("{$base}-480w.webp");
        Storage::disk('public')->assertExists("{$base}-800w.webp");

        // Re-running job is strictly idempotent (creates 0 extra variants)
        $this->assertSame(0, ImageOptimizer::generateVariants($primaryRelative, 80));

        // Missing primary image fails gracefully without crashing worker
        $this->assertSame(0, ImageOptimizer::generateVariants('uploads/work/deleted-file.webp', 80));
    }

    public function test_database_queue_persists_and_processes_media_job_end_to_end(): void
    {
        Storage::fake('public');
        config(['queue.default' => 'database']);

        $file = UploadedFile::fake()->image('queued-gallery.jpg', 1000, 667);
        $url = ImageOptimizer::storeOptimized($file, 'uploads/work/gallery', deferVariants: true);
        $primaryRelative = Str::after($url, '/storage/');
        $base = substr($primaryRelative, 0, -5);

        $this->assertSame(1, DB::table('jobs')->where('queue', 'media')->count());

        Artisan::call('queue:work', [
            '--queue' => 'emails,media,default',
            '--once' => true,
            '--tries' => 3,
        ]);

        $this->assertSame(0, DB::table('jobs')->count());
        $this->assertSame(0, DB::table('failed_jobs')->count());
        Storage::disk('public')->assertExists("{$base}-480w.webp");
        Storage::disk('public')->assertExists("{$base}-800w.webp");
    }
}
