<?php

use App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\ChildController;
use App\Http\Controllers\Api\CoachAreaController;
use App\Http\Controllers\Api\OverviewController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\PublicController;
use App\Models\Page;
use Illuminate\Support\Facades\Route;

/*
 * Every route here is served under /api and returns JSON (photos excepted).
 * Keep the endpoint list in the root README.md in step with this file.
 */

Route::get('/health', fn () => response()->json(['status' => 'ok']));

Route::get('/options', [PublicController::class, 'options']);
Route::get('/plans', [PublicController::class, 'plans']);
Route::get('/pages/{slug}', [PublicController::class, 'page'])->whereIn('slug', Page::SLUGS);
Route::get('/photos/{player}', [PublicController::class, 'photo'])->middleware('signed:relative')->name('players.photo');
Route::get('/assessment-files/{file}', [PublicController::class, 'assessmentFile'])->middleware('signed:relative')->name('assessments.file');

// Mobile app: sign-up and login
Route::prefix('auth')->controller(AuthController::class)->group(function () {
    Route::middleware('throttle:codes')->group(function () {
        Route::post('/register', 'register');
        Route::post('/resend-code', 'resendCode');
        Route::post('/forgot-password', 'forgotPassword');
    });
    Route::middleware('throttle:login')->group(function () {
        Route::post('/verify', 'verify');
        Route::post('/login', 'login');
        Route::post('/reset-password', 'resetPassword');
    });
    Route::post('/logout', 'logout')->middleware('auth:sanctum');
});

// Mobile app: everyone who is logged in
Route::middleware(['auth:sanctum', 'account:parent,player,coach'])->get('/profile', [ProfileController::class, 'show']);

// Mobile app: parents and children. A child only sees their own bookings.
Route::middleware(['auth:sanctum', 'account:parent,player'])->group(function () {
    Route::get('/overview', [OverviewController::class, 'show']);
    Route::get('/bookings', [BookingController::class, 'index']);
    Route::get('/bookings/{booking}', [BookingController::class, 'show'])->whereNumber('booking');
});

Route::middleware(['auth:sanctum', 'account:parent'])->group(function () {
    Route::post('/profile/accept-terms', [ProfileController::class, 'acceptTerms']);

    Route::middleware('terms')->group(function () {
        Route::controller(ProfileController::class)->prefix('profile')->group(function () {
            Route::put('/', 'update')->middleware('throttle:codes');
            Route::put('/password', 'updatePassword')->middleware('throttle:login');
            Route::post('/verify-email', 'verifyEmail')->middleware('throttle:login');
        });

        Route::controller(BookingController::class)->whereNumber(['session', 'booking', 'child'])->group(function () {
            Route::get('/sessions', 'sessions');
            Route::get('/sessions/{session}', 'session');
            Route::post('/bookings', 'store');
            Route::post('/bookings/{booking}/cancel', 'cancel');
            Route::post('/bookings/{booking}/move', 'move');
            Route::get('/children/{child}/journey', 'journey');
        });

        Route::get('/notices', [OverviewController::class, 'notices']);
        Route::post('/notices/read', [OverviewController::class, 'read']);

        Route::controller(ChildController::class)->prefix('children')->whereNumber('child')->group(function () {
            Route::get('/', 'index');
            Route::post('/', 'store');
            Route::get('/{child}', 'show');
            Route::put('/{child}', 'update');
            Route::post('/{child}/photo', 'storePhoto');
            Route::delete('/{child}/photo', 'destroyPhoto');
            Route::put('/{child}/login', 'enableLogin');
            Route::delete('/{child}/login', 'disableLogin');
        });
    });
});

// Mobile app: coaches
Route::middleware(['auth:sanctum', 'account:coach'])->prefix('coach')->controller(CoachAreaController::class)->group(function () {
    Route::get('/sessions', 'sessions');
    Route::get('/sessions/{session}', 'session')->whereNumber('session');
    Route::put('/bookings/{booking}/attendance', 'attendance');
    Route::put('/bookings/{booking}/assessment', 'assess');
    Route::post('/bookings/{booking}/files', 'storeFile');
    Route::delete('/files/{file}', 'destroyFile');
    Route::put('/password', [ProfileController::class, 'updatePassword'])->middleware('throttle:login');
});

// Admin Panel
Route::post('/admin/login', [Admin\SessionController::class, 'store'])->middleware('throttle:login');

Route::middleware(['auth:sanctum', 'account:admin'])->prefix('admin')->group(function () {
    Route::get('/me', [Admin\SessionController::class, 'show']);
    Route::post('/logout', [Admin\SessionController::class, 'destroy']);
    Route::get('/dashboard', Admin\DashboardController::class);

    foreach (['parents' => Admin\ParentController::class, 'players' => Admin\PlayerController::class, 'coaches' => Admin\CoachController::class] as $name => $controller) {
        Route::apiResource($name, $controller)->except('destroy');
        Route::patch("/{$name}/{".str($name)->singular().'}/status', [$controller, 'updateStatus']);
    }
    Route::post('/players/{player}/photo', [Admin\PlayerController::class, 'storePhoto']);
    Route::get('/players/{player}/journey', [Admin\PlayerController::class, 'journey']);
    Route::patch('/players/{player}/stage', [Admin\PlayerController::class, 'updateStage']);
    Route::post('/players/{player}/another-trial', [Admin\PlayerController::class, 'allowTrial']);
    Route::patch('/players/{player}/offers/{offer}', [Admin\PlayerController::class, 'updateOffer']);

    // Classes and trials, their dates and who is booked
    Route::apiResource('programmes', Admin\ProgrammeController::class)->except('destroy');
    Route::controller(Admin\ProgrammeController::class)->prefix('programmes/{programme}')->group(function () {
        Route::patch('/status', 'updateStatus');
        Route::post('/players', 'addPlayer');
        Route::delete('/players/{player}', 'removePlayer');
    });
    Route::controller(Admin\CalendarController::class)->prefix('calendar')->group(function () {
        Route::get('/', 'index');
        Route::get('/{session}', 'show');
        Route::put('/{session}', 'update');
        Route::post('/{session}/cancel', 'cancel');
    });
    Route::controller(Admin\BookingController::class)->group(function () {
        Route::get('/bookings', 'index');
        Route::post('/bookings', 'store');
        Route::post('/bookings/{booking}/cancel', 'cancel');
        Route::put('/bookings/{booking}/attendance', 'attendance');
        Route::put('/bookings/{booking}/paid', 'paid');
        Route::put('/bookings/{booking}/assessment', 'assess');
        Route::post('/bookings/{booking}/files', 'storeFile');
        Route::delete('/files/{file}', 'destroyFile');
        Route::get('/assessments', 'assessments');
    });

    Route::apiResource('plans', Admin\PlanController::class)->only('index', 'store', 'update');
    Route::patch('/plans/{plan}/status', [Admin\PlanController::class, 'updateStatus']);

    // From the website: requests for a free session and memberships sold
    Route::apiResource('session-requests', Admin\SessionRequestController::class)->only('index', 'update');
    Route::apiResource('orders', Admin\OrderController::class)->only('index', 'show', 'update');

    Route::controller(Admin\ListController::class)->whereIn('list', ['sports', 'locations'])->group(function () {
        Route::get('/{list}', 'index');
        Route::post('/{list}', 'store');
        Route::put('/{list}/{id}', 'update')->whereNumber('id');
    });

    Route::controller(Admin\ContentController::class)->prefix('content')->group(function () {
        Route::get('/', 'index');
        Route::put('/contact', 'updateContact');
        Route::put('/pages/{slug}', 'updatePage')->whereIn('slug', Page::SLUGS);
    });
});
