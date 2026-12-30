<?php

use App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ChildController;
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

// Mobile app: parents and children
Route::middleware(['auth:sanctum', 'account:parent,player'])->get('/profile', [ProfileController::class, 'show']);

Route::middleware(['auth:sanctum', 'account:parent'])->group(function () {
    Route::post('/profile/accept-terms', [ProfileController::class, 'acceptTerms']);

    Route::middleware('terms')->group(function () {
        Route::controller(ProfileController::class)->prefix('profile')->group(function () {
            Route::put('/', 'update')->middleware('throttle:codes');
            Route::put('/password', 'updatePassword')->middleware('throttle:login');
            Route::post('/verify-email', 'verifyEmail')->middleware('throttle:login');
        });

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
