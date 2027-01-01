<?php

use App\Http\Controllers\Admin\AccountController;
use App\Http\Controllers\Admin\ActivityController;
use App\Http\Controllers\Admin\AnalyticsController;
use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\BackupController;
use App\Http\Controllers\Admin\CaseStudyController;
use App\Http\Controllers\Admin\ClientController;
use App\Http\Controllers\Admin\CommandCenterController;
use App\Http\Controllers\Admin\ContentController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\FaqController;
use App\Http\Controllers\Admin\LeadController;
use App\Http\Controllers\Admin\MediaLibraryController;
use App\Http\Controllers\Admin\PasswordResetController;
use App\Http\Controllers\Admin\PostController;
use App\Http\Controllers\Admin\ProposalController;
use App\Http\Controllers\Admin\QueueMonitorController;
use App\Http\Controllers\Admin\ServiceController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\TestimonialController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\ClientErrorController;
use App\Http\Controllers\ConsultationController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\InsightController;
use App\Http\Controllers\NewsletterController;
use App\Http\Controllers\PageController;
use App\Http\Controllers\PreviewController;
use App\Http\Controllers\PublicProposalController;
use App\Http\Controllers\PublicSearchController;
use App\Http\Controllers\SitemapController;
use Illuminate\Support\Facades\Route;

// Health probes & privacy-safe frontend error telemetry
Route::middleware('throttle:health-check')->group(function () {
    Route::get('/health/live', [HealthController::class, 'live'])->name('health.live');
    Route::get('/health/ready', [HealthController::class, 'ready'])->name('health.ready');
});

Route::post('/telemetry/errors', [ClientErrorController::class, 'store'])
    ->middleware('throttle:client-errors')
    ->name('telemetry.errors');

// Public Executive Website & Technical SEO
Route::middleware('throttle:public-read')->group(function () {
    Route::get('/robots.txt', [SitemapController::class, 'robots'])->name('robots');
    Route::get('/sitemap.xml', [SitemapController::class, 'index'])->name('sitemap');
    Route::get('/', [PageController::class, 'home'])->name('home');
    Route::get('/capabilities', [PageController::class, 'capabilities'])->name('capabilities');
    Route::get('/work/{slug}', [PageController::class, 'caseStudy'])->name('work.show');
    Route::get('/insights/{slug}', [InsightController::class, 'show'])->name('insights.show');
    Route::get('/process', [PageController::class, 'process'])->name('process');
    Route::get('/about', [PageController::class, 'about'])->name('about');
    Route::get('/audit', [PageController::class, 'audit'])->name('audit');
    Route::get('/legal/{slug}', [PageController::class, 'legal'])->name('legal');
});

Route::middleware('throttle:public-search')->group(function () {
    Route::get('/work', [PageController::class, 'work'])->name('work');
    Route::get('/insights', [InsightController::class, 'index'])->name('insights.index');
    Route::get('/search', [PublicSearchController::class, 'index'])->name('search');
});

Route::post('/audit', [ConsultationController::class, 'store'])
    ->middleware('throttle:audit-submit')
    ->name('audit.store');

// Client-facing Proposal Portal (tokenized, noindex, no-store)
Route::middleware('throttle:public-read')->group(function () {
    Route::get('/p/{token}', [PublicProposalController::class, 'show'])->name('proposal.client.show');
    Route::get('/p/{token}/pdf', [PublicProposalController::class, 'pdf'])->name('proposal.client.pdf');
    Route::get('/newsletter/confirm/{token}', [NewsletterController::class, 'confirm'])->name('newsletter.confirm');
    Route::get('/newsletter/unsubscribe/{token}', [NewsletterController::class, 'unsubscribe'])->name('newsletter.unsubscribe');
});

Route::post('/p/{token}/respond', [PublicProposalController::class, 'respond'])
    ->middleware('throttle:audit-submit')
    ->name('proposal.client.respond');

Route::post('/newsletter/subscribe', [NewsletterController::class, 'subscribe'])
    ->middleware('throttle:audit-submit')
    ->name('newsletter.subscribe');

// Signed Draft Preview Links (noindex, expires automatically)
Route::middleware(['signed', 'throttle:public-read'])->group(function () {
    Route::get('/preview/insights/{post}', [PreviewController::class, 'post'])->name('preview.post');
    Route::get('/preview/work/{caseStudy}', [PreviewController::class, 'caseStudy'])->name('preview.case_study');
});

// Password Reset named route (required by Laravel Password Broker)
Route::get('/admin/reset-password/{token}', [PasswordResetController::class, 'showResetForm'])
    ->middleware('guest')
    ->name('password.reset');

// Admin Authentication & Role-Protected Command Desk
Route::prefix('admin')->name('admin.')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])
        ->middleware('throttle:auth-login')
        ->name('login.store');

    Route::middleware('guest')->group(function () {
        Route::get('/forgot-password', [PasswordResetController::class, 'showLinkRequestForm'])
            ->name('password.request');
        Route::post('/forgot-password', [PasswordResetController::class, 'sendResetLinkEmail'])
            ->middleware('throttle:auth-password-reset')
            ->name('password.email');
        Route::post('/reset-password', [PasswordResetController::class, 'reset'])
            ->middleware('throttle:auth-password-reset')
            ->name('password.update');
    });

    Route::middleware(['auth', 'role:super_admin,consultant,project_manager,finance,editor', 'throttle:admin-general'])->group(function () {
        Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
        Route::get('/', [DashboardController::class, 'index'])->name('dashboard');

        Route::get('/account', [AccountController::class, 'index'])->name('account.index');
        Route::patch('/account/profile', [AccountController::class, 'updateProfile'])->name('account.profile');
        Route::patch('/account/password', [AccountController::class, 'updatePassword'])
            ->middleware('throttle:admin-sensitive')
            ->name('account.password');

        Route::get('/notifications-summary', [CommandCenterController::class, 'notifications'])->name('notifications.summary');
        Route::get('/quick-search', [CommandCenterController::class, 'search'])->name('quick_search');

        // Confidential Lead CRM & Analytics: Super Admin & Lead Consultants only
        Route::middleware('role:super_admin,consultant')->group(function () {
            Route::get('/analytics', [AnalyticsController::class, 'index'])->name('analytics.index');
            Route::get('/leads', [LeadController::class, 'index'])->name('leads.index');
            Route::get('/leads/export', [LeadController::class, 'export'])
                ->middleware('throttle:admin-sensitive')
                ->name('leads.export');
            Route::patch('/leads/{lead}', [LeadController::class, 'update'])->name('leads.update');
            Route::post('/leads/{lead}/convert', [ClientController::class, 'convertLead'])
                ->middleware('throttle:admin-sensitive')
                ->name('leads.convert');
            Route::delete('/leads/{lead}', [LeadController::class, 'destroy'])->name('leads.destroy');
            Route::post('/leads/{id}/restore', [LeadController::class, 'restore'])->name('leads.restore');
        });

        // Client Operations CRM
        Route::middleware('role:super_admin,consultant,project_manager,finance')->group(function () {
            Route::get('/clients', [ClientController::class, 'index'])->name('clients.index');
            Route::post('/clients', [ClientController::class, 'store'])->name('clients.store');
            Route::get('/clients/{client}', [ClientController::class, 'show'])->name('clients.show');
            Route::patch('/clients/{client}', [ClientController::class, 'update'])->name('clients.update');
            Route::delete('/clients/{client}', [ClientController::class, 'destroy'])->name('clients.destroy');
            Route::post('/clients/{id}/restore', [ClientController::class, 'restore'])->name('clients.restore');
            Route::post('/clients/{client}/contacts', [ClientController::class, 'storeContact'])->name('clients.contacts.store');
            Route::patch('/clients/{client}/contacts/{contact}', [ClientController::class, 'updateContact'])->name('clients.contacts.update');
            Route::delete('/clients/{client}/contacts/{contact}', [ClientController::class, 'destroyContact'])->name('clients.contacts.destroy');

            Route::get('/proposals', [ProposalController::class, 'index'])->name('proposals.index');
            Route::post('/proposals', [ProposalController::class, 'store'])->name('proposals.store');
            Route::get('/proposals/{proposal}', [ProposalController::class, 'show'])->name('proposals.show');
            Route::patch('/proposals/{proposal}', [ProposalController::class, 'update'])->name('proposals.update');
            Route::post('/proposals/{proposal}/send', [ProposalController::class, 'send'])
                ->middleware('throttle:admin-sensitive')
                ->name('proposals.send');
            Route::post('/proposals/{proposal}/clone-version', [ProposalController::class, 'cloneVersion'])->name('proposals.clone');
            Route::get('/proposals/{proposal}/print', [ProposalController::class, 'print'])->name('proposals.print');
            Route::get('/proposals/{proposal}/pdf', [ProposalController::class, 'pdf'])->name('proposals.pdf');
            Route::post('/proposals/{proposal}/share-link', [ProposalController::class, 'generateShareLink'])->name('proposals.share_link');
            Route::delete('/proposals/{proposal}/share-link', [ProposalController::class, 'revokeShareLink'])->name('proposals.share_link.revoke');
            Route::patch('/proposals/{proposal}/payment-link', [ProposalController::class, 'updatePaymentLink'])->name('proposals.payment_link');
            Route::delete('/proposals/{proposal}', [ProposalController::class, 'destroy'])->name('proposals.destroy');
        });

        // Content Management: Super Admin & Content Editors
        Route::middleware('role:super_admin,editor')->group(function () {
            Route::get('/work', [CaseStudyController::class, 'index'])->name('work.index');
            Route::post('/work', [CaseStudyController::class, 'store'])->name('work.store');
            Route::post('/work/categories', [CaseStudyController::class, 'storeCategory'])->name('work.categories.store');
            Route::patch('/work/categories/{category}', [CaseStudyController::class, 'updateCategory'])->name('work.categories.update');
            Route::delete('/work/categories/{category}', [CaseStudyController::class, 'destroyCategory'])->name('work.categories.destroy');
            Route::post('/work/{caseStudy}', [CaseStudyController::class, 'update'])->name('work.update');
            Route::delete('/work/{caseStudy}', [CaseStudyController::class, 'destroy'])->name('work.destroy');
            Route::post('/work/{id}/restore', [CaseStudyController::class, 'restore'])->name('work.restore');
            Route::post('/work/{caseStudy}/images', [CaseStudyController::class, 'storeGalleryImages'])->name('work.images.store');
            Route::patch('/work/{caseStudy}/images/reorder', [CaseStudyController::class, 'reorderGalleryImages'])->name('work.images.reorder');
            Route::delete('/work/{caseStudy}/images/{image}', [CaseStudyController::class, 'destroyGalleryImage'])->name('work.images.destroy');

            Route::get('/capabilities', [ServiceController::class, 'index'])->name('services.index');
            Route::post('/capabilities', [ServiceController::class, 'store'])->name('services.store');
            Route::match(['patch', 'post'], '/capabilities/{service}', [ServiceController::class, 'update'])->name('services.update');
            Route::delete('/capabilities/{service}', [ServiceController::class, 'destroy'])->name('services.destroy');

            Route::get('/faqs', [FaqController::class, 'index'])->name('faqs.index');
            Route::post('/faqs', [FaqController::class, 'store'])->name('faqs.store');
            Route::patch('/faqs/{faq}', [FaqController::class, 'update'])->name('faqs.update');
            Route::delete('/faqs/{faq}', [FaqController::class, 'destroy'])->name('faqs.destroy');

            Route::get('/content', [ContentController::class, 'index'])->name('content.index');
            Route::post('/content/legal', [ContentController::class, 'storeLegalPage'])->name('content.legal.store');
            Route::patch('/content/legal/{legalPage}', [ContentController::class, 'updateLegalPage'])->name('content.legal.update');
            Route::delete('/content/legal/{legalPage}', [ContentController::class, 'destroyLegalPage'])->name('content.legal.destroy');
            Route::post('/content/process', [ContentController::class, 'storeProcessStage'])->name('content.process.store');
            Route::patch('/content/process/{processStage}', [ContentController::class, 'updateProcessStage'])->name('content.process.update');
            Route::delete('/content/process/{processStage}', [ContentController::class, 'destroyProcessStage'])->name('content.process.destroy');
            Route::post('/content/models', [ContentController::class, 'storeEngagementModel'])->name('content.models.store');
            Route::patch('/content/models/{engagementModel}', [ContentController::class, 'updateEngagementModel'])->name('content.models.update');
            Route::delete('/content/models/{engagementModel}', [ContentController::class, 'destroyEngagementModel'])->name('content.models.destroy');

            Route::get('/testimonials', [TestimonialController::class, 'index'])->name('testimonials.index');
            Route::post('/testimonials', [TestimonialController::class, 'store'])->name('testimonials.store');
            Route::post('/testimonials/{testimonial}', [TestimonialController::class, 'update'])->name('testimonials.update');
            Route::delete('/testimonials/{testimonial}', [TestimonialController::class, 'destroy'])->name('testimonials.destroy');
            Route::post('/testimonials/{id}/restore', [TestimonialController::class, 'restore'])->name('testimonials.restore');

            Route::get('/insights', [PostController::class, 'index'])->name('insights.index');
            Route::post('/insights', [PostController::class, 'store'])->name('insights.store');
            Route::post('/insights/categories', [PostController::class, 'storeCategory'])->name('insights.categories.store');
            Route::delete('/insights/categories/{category}', [PostController::class, 'destroyCategory'])->name('insights.categories.destroy');
            Route::post('/insights/{post}', [PostController::class, 'update'])->name('insights.update');
            Route::delete('/insights/{post}', [PostController::class, 'destroy'])->name('insights.destroy');
            Route::post('/insights/{id}/restore', [PostController::class, 'restore'])->name('insights.restore');

            Route::get('/media', [MediaLibraryController::class, 'index'])->name('media.index');
            Route::post('/media', [MediaLibraryController::class, 'store'])->name('media.store');
            Route::delete('/media', [MediaLibraryController::class, 'destroy'])->name('media.destroy');

            Route::get('/newsletter', [NewsletterController::class, 'adminIndex'])->name('newsletter.index');
            Route::get('/newsletter/export', [NewsletterController::class, 'adminExport'])
                ->middleware('throttle:admin-sensitive')
                ->name('newsletter.export');
            Route::delete('/newsletter/{subscriber}', [NewsletterController::class, 'adminDestroy'])->name('newsletter.destroy');
        });

        // Global Governance, Team Management & Activity Audit Log: Super Admin only
        Route::middleware('role:super_admin')->group(function () {
            Route::get('/users', [UserController::class, 'index'])->name('users.index');
            Route::post('/users', [UserController::class, 'store'])->name('users.store');
            Route::patch('/users/{user}', [UserController::class, 'update'])->name('users.update');
            Route::patch('/users/{user}/status', [UserController::class, 'toggleStatus'])->name('users.status');
            Route::patch('/users/{user}/password', [UserController::class, 'resetPassword'])
                ->middleware('throttle:admin-sensitive')
                ->name('users.password');
            Route::post('/users/{user}/send-reset-link', [UserController::class, 'sendResetLink'])
                ->middleware('throttle:admin-sensitive')
                ->name('users.send_reset_link');

            Route::get('/settings', [SettingController::class, 'index'])->name('settings.index');
            Route::patch('/settings', [SettingController::class, 'update'])->name('settings.update');
            Route::post('/settings/media', [SettingController::class, 'uploadMedia'])->name('settings.media.upload');
            Route::delete('/settings/media', [SettingController::class, 'removeMedia'])->name('settings.media.remove');
            Route::patch('/settings/telegram', [SettingController::class, 'updateTelegram'])->name('settings.telegram.update');
            Route::post('/settings/telegram/test', [SettingController::class, 'testTelegram'])
                ->middleware('throttle:admin-sensitive')
                ->name('settings.telegram.test');
            Route::post('/settings/telegram/daily-report', [SettingController::class, 'sendTelegramDailyReport'])
                ->middleware('throttle:admin-sensitive')
                ->name('settings.telegram.daily_report');
            Route::get('/activity', [ActivityController::class, 'index'])->name('activity.index');
            Route::get('/health', [HealthController::class, 'page'])->name('health.index');
            Route::get('/system-health', [HealthController::class, 'diagnostics'])->name('system_health');

            Route::get('/backups', [BackupController::class, 'index'])->name('backups.index');
            Route::post('/backups/run', [BackupController::class, 'run'])
                ->middleware('throttle:admin-sensitive')
                ->name('backups.run');
            Route::get('/backups/{filename}/download', [BackupController::class, 'download'])
                ->middleware('throttle:admin-sensitive')
                ->name('backups.download');
            Route::delete('/backups/{filename}', [BackupController::class, 'destroy'])->name('backups.destroy');

            Route::get('/jobs', [QueueMonitorController::class, 'index'])->name('jobs.index');
            Route::post('/jobs/retry-all', [QueueMonitorController::class, 'retryAll'])
                ->middleware('throttle:admin-sensitive')
                ->name('jobs.retry_all');
            Route::post('/jobs/{uuid}/retry', [QueueMonitorController::class, 'retry'])
                ->middleware('throttle:admin-sensitive')
                ->name('jobs.retry');
            Route::delete('/jobs/{uuid}', [QueueMonitorController::class, 'forget'])->name('jobs.forget');
        });
    });
});
