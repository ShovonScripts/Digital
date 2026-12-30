<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\CaseStudyController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\FaqController;
use App\Http\Controllers\Admin\LeadController;
use App\Http\Controllers\Admin\ServiceController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\ConsultationController;
use App\Http\Controllers\PageController;
use Illuminate\Support\Facades\Route;

// Public Executive Website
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

// Admin Authentication
Route::prefix('admin')->name('admin.')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])
        ->middleware('throttle:10,1')
        ->name('login.store');

    Route::middleware('auth')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
        Route::get('/', [DashboardController::class, 'index'])->name('dashboard');

        Route::get('/leads', [LeadController::class, 'index'])->name('leads.index');
        Route::patch('/leads/{lead}', [LeadController::class, 'update'])->name('leads.update');
        Route::delete('/leads/{lead}', [LeadController::class, 'destroy'])->name('leads.destroy');

        Route::get('/work', [CaseStudyController::class, 'index'])->name('work.index');
        Route::post('/work', [CaseStudyController::class, 'store'])->name('work.store');
        Route::post('/work/{caseStudy}', [CaseStudyController::class, 'update'])->name('work.update');
        Route::delete('/work/{caseStudy}', [CaseStudyController::class, 'destroy'])->name('work.destroy');

        Route::get('/capabilities', [ServiceController::class, 'index'])->name('services.index');
        Route::patch('/capabilities/{service}', [ServiceController::class, 'update'])->name('services.update');

        Route::get('/faqs', [FaqController::class, 'index'])->name('faqs.index');
        Route::post('/faqs', [FaqController::class, 'store'])->name('faqs.store');
        Route::patch('/faqs/{faq}', [FaqController::class, 'update'])->name('faqs.update');
        Route::delete('/faqs/{faq}', [FaqController::class, 'destroy'])->name('faqs.destroy');

        Route::get('/settings', [SettingController::class, 'index'])->name('settings.index');
        Route::patch('/settings', [SettingController::class, 'update'])->name('settings.update');
    });
});
