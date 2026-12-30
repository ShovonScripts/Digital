<?php

use App\Http\Controllers\Admin\AccountController;
use App\Http\Controllers\Admin\ActivityController;
use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\CaseStudyController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\FaqController;
use App\Http\Controllers\Admin\LeadController;
use App\Http\Controllers\Admin\PasswordResetController;
use App\Http\Controllers\Admin\ServiceController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\TestimonialController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\ConsultationController;
use App\Http\Controllers\PageController;
use App\Http\Controllers\SitemapController;
use Illuminate\Support\Facades\Route;

// Public Executive Website & Technical SEO
Route::get('/robots.txt', [SitemapController::class, 'robots'])->name('robots');
Route::get('/sitemap.xml', [SitemapController::class, 'index'])->name('sitemap');
Route::get('/', [PageController::class, 'home'])->name('home');
Route::get('/capabilities', [PageController::class, 'capabilities'])->name('capabilities');
Route::get('/work', [PageController::class, 'work'])->name('work');
Route::get('/work/{slug}', [PageController::class, 'caseStudy'])->name('work.show');
Route::get('/process', [PageController::class, 'process'])->name('process');
Route::get('/about', [PageController::class, 'about'])->name('about');
Route::get('/audit', [PageController::class, 'audit'])->name('audit');
Route::post('/audit', [ConsultationController::class, 'store'])
    ->middleware('throttle:10,1')
    ->name('audit.store');
Route::get('/legal/{slug}', [PageController::class, 'legal'])->name('legal');

// Password Reset named route (required by Laravel Password Broker)
Route::get('/admin/reset-password/{token}', [PasswordResetController::class, 'showResetForm'])
    ->middleware('guest')
    ->name('password.reset');

// Admin Authentication & Role-Protected Command Desk
Route::prefix('admin')->name('admin.')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])
        ->middleware('throttle:10,1')
        ->name('login.store');

    Route::middleware('guest')->group(function () {
        Route::get('/forgot-password', [PasswordResetController::class, 'showLinkRequestForm'])
            ->name('password.request');
        Route::post('/forgot-password', [PasswordResetController::class, 'sendResetLinkEmail'])
            ->middleware('throttle:5,1')
            ->name('password.email');
        Route::post('/reset-password', [PasswordResetController::class, 'reset'])
            ->middleware('throttle:5,1')
            ->name('password.update');
    });

    Route::middleware(['auth', 'role:super_admin,consultant,editor'])->group(function () {
        Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
        Route::get('/', [DashboardController::class, 'index'])->name('dashboard');

        Route::get('/account', [AccountController::class, 'index'])->name('account.index');
        Route::patch('/account/profile', [AccountController::class, 'updateProfile'])->name('account.profile');
        Route::patch('/account/password', [AccountController::class, 'updatePassword'])->name('account.password');

        // Confidential Lead CRM: Super Admin & Lead Consultants only
        Route::middleware('role:super_admin,consultant')->group(function () {
            Route::get('/leads', [LeadController::class, 'index'])->name('leads.index');
            Route::get('/leads/export', [LeadController::class, 'export'])->name('leads.export');
            Route::patch('/leads/{lead}', [LeadController::class, 'update'])->name('leads.update');
            Route::delete('/leads/{lead}', [LeadController::class, 'destroy'])->name('leads.destroy');
            Route::post('/leads/{id}/restore', [LeadController::class, 'restore'])->name('leads.restore');
        });

        // Content Management: Super Admin & Content Editors
        Route::middleware('role:super_admin,editor')->group(function () {
            Route::get('/work', [CaseStudyController::class, 'index'])->name('work.index');
            Route::post('/work', [CaseStudyController::class, 'store'])->name('work.store');
            Route::post('/work/{caseStudy}', [CaseStudyController::class, 'update'])->name('work.update');
            Route::delete('/work/{caseStudy}', [CaseStudyController::class, 'destroy'])->name('work.destroy');
            Route::post('/work/{id}/restore', [CaseStudyController::class, 'restore'])->name('work.restore');
            Route::post('/work/{caseStudy}/images', [CaseStudyController::class, 'storeGalleryImages'])->name('work.images.store');
            Route::patch('/work/{caseStudy}/images/reorder', [CaseStudyController::class, 'reorderGalleryImages'])->name('work.images.reorder');
            Route::delete('/work/{caseStudy}/images/{image}', [CaseStudyController::class, 'destroyGalleryImage'])->name('work.images.destroy');

            Route::get('/capabilities', [ServiceController::class, 'index'])->name('services.index');
            Route::patch('/capabilities/{service}', [ServiceController::class, 'update'])->name('services.update');

            Route::get('/faqs', [FaqController::class, 'index'])->name('faqs.index');
            Route::post('/faqs', [FaqController::class, 'store'])->name('faqs.store');
            Route::patch('/faqs/{faq}', [FaqController::class, 'update'])->name('faqs.update');
            Route::delete('/faqs/{faq}', [FaqController::class, 'destroy'])->name('faqs.destroy');

            Route::get('/testimonials', [TestimonialController::class, 'index'])->name('testimonials.index');
            Route::post('/testimonials', [TestimonialController::class, 'store'])->name('testimonials.store');
            Route::post('/testimonials/{testimonial}', [TestimonialController::class, 'update'])->name('testimonials.update');
            Route::delete('/testimonials/{testimonial}', [TestimonialController::class, 'destroy'])->name('testimonials.destroy');
            Route::post('/testimonials/{id}/restore', [TestimonialController::class, 'restore'])->name('testimonials.restore');
        });

        // Global Governance, Team Management & Activity Audit Log: Super Admin only
        Route::middleware('role:super_admin')->group(function () {
            Route::get('/users', [UserController::class, 'index'])->name('users.index');
            Route::post('/users', [UserController::class, 'store'])->name('users.store');
            Route::patch('/users/{user}', [UserController::class, 'update'])->name('users.update');
            Route::patch('/users/{user}/status', [UserController::class, 'toggleStatus'])->name('users.status');
            Route::patch('/users/{user}/password', [UserController::class, 'resetPassword'])->name('users.password');
            Route::post('/users/{user}/send-reset-link', [UserController::class, 'sendResetLink'])->name('users.send_reset_link');

            Route::get('/settings', [SettingController::class, 'index'])->name('settings.index');
            Route::patch('/settings', [SettingController::class, 'update'])->name('settings.update');
            Route::get('/activity', [ActivityController::class, 'index'])->name('activity.index');
        });
    });
});
