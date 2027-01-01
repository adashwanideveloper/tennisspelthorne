<?php

use App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\ChildController;
use App\Http\Controllers\Api\CoachAreaController;
use App\Http\Controllers\Api\FormController;
use App\Http\Controllers\Api\MembershipController;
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

Route::get('/banners/{banner}/image', [PublicController::class, 'banner'])->name('banners.image');

// Other websites: the three forms, with a key from the Admin Panel. See docs/WEBSITE-FORMS.md
Route::middleware('form-key')->prefix('forms')->controller(FormController::class)->group(function () {
    Route::get('/options', 'options');
    Route::get('/sessions', 'sessions');
    Route::middleware('throttle:form-api')->group(function () {
        Route::post('/enquiry', 'enquiry');
        Route::post('/membership', 'membership');
        Route::post('/booking', 'booking');
    });
    Route::post('/booking/code', 'code')->middleware('throttle:codes');
    Route::post('/booking/verify', 'verify')->middleware('throttle:login');
});

// Mobile app: sign-up and login
Route::prefix('auth')->controller(AuthController::class)->group(function () {
    Route::middleware('throttle:codes')->group(function () {
        Route::post('/register', 'register');
        Route::post('/resend-code', 'resendCode');
        Route::post('/forgot-password', 'forgotPassword');
        Route::post('/login-code', 'sendLoginCode');
    });
    Route::middleware('throttle:login')->group(function () {
        Route::post('/verify', 'verify');
        Route::post('/login', 'login');
        Route::post('/reset-password', 'resetPassword');
        Route::post('/login-with-code', 'loginWithCode');
        Route::post('/login-with-ticket', 'loginWithTicket');
        Route::post('/apple', 'loginWithApple');
    });
    Route::post('/logout', 'logout')->middleware('auth:sanctum');
});

// Mobile app: everyone who is logged in
Route::middleware(['auth:sanctum', 'account:parent,player,coach'])->group(function () {
    Route::get('/profile', [ProfileController::class, 'show']);
    Route::post('/push-tokens', [ProfileController::class, 'addPushToken']);
});

// Mobile app: parents and children. A child only sees their own bookings.
Route::middleware(['auth:sanctum', 'account:parent,player'])->group(function () {
    Route::get('/overview', [OverviewController::class, 'show']);
    Route::get('/bookings', [BookingController::class, 'index']);
    Route::get('/bookings/{booking}', [BookingController::class, 'show'])->whereNumber('booking');
});

Route::middleware(['auth:sanctum', 'account:parent'])->group(function () {
    Route::post('/profile/accept-terms', [ProfileController::class, 'acceptTerms']);
    Route::post('/profile/delete', [ProfileController::class, 'destroy'])->middleware('throttle:login');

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

        Route::controller(MembershipController::class)->whereNumber(['child', 'payment', 'booking'])->group(function () {
            Route::prefix('children/{child}/membership')->group(function () {
                Route::get('/', 'show');
                Route::post('/', 'choose');
                Route::post('/change', 'change');
                Route::post('/cancel', 'cancel');
                Route::post('/keep', 'keep');
            });
            Route::get('/payments', 'payments');
            Route::get('/payments/{payment}', 'payment');
            Route::post('/payments/{payment}/pay', 'pay');
            Route::post('/bookings/{booking}/pay', 'payBooking');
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

// Every route here needs `may:<section>`, so a role only reaches what the Admin has chosen for it (App\Enums\Section).
Route::middleware(['auth:sanctum', 'account:admin'])->prefix('admin')->group(function () {
    // For everybody who can log in to the Admin Panel. The dashboard leaves out what the role does not include.
    Route::get('/me', [Admin\SessionController::class, 'show']);
    Route::post('/logout', [Admin\SessionController::class, 'destroy']);
    Route::put('/password', [ProfileController::class, 'updatePassword'])->middleware('throttle:login');
    Route::get('/dashboard', Admin\DashboardController::class);
    Route::get('/choices', Admin\ChoicesController::class);

    // Who can log in here, and what they can do. Only for Admins with full access.
    Route::middleware('may:everything')->group(function () {
        Route::apiResource('roles', Admin\StaffRoleController::class)->except('show')->parameters(['roles' => 'staffRole']);
        Route::controller(Admin\TeamController::class)->prefix('team')->group(function () {
            Route::get('/', 'index');
            Route::post('/', 'store');
            Route::put('/{id}', 'update')->whereNumber('id');
            Route::patch('/{id}/status', 'updateStatus')->whereNumber('id');
            Route::delete('/{id}', 'destroy')->whereNumber('id');
        });
        Route::delete('/parents/{parent}', [Admin\ParentController::class, 'destroy']);
    });

    Route::middleware('may:people')->group(function () {
        foreach (['parents' => Admin\ParentController::class, 'players' => Admin\PlayerController::class] as $name => $controller) {
            Route::apiResource($name, $controller)->except('destroy');
            Route::patch("/{$name}/{".str($name)->singular().'}/status', [$controller, 'updateStatus']);
        }
        Route::post('/players/{player}/photo', [Admin\PlayerController::class, 'storePhoto']);
    });
    Route::middleware('may:coaches')->group(function () {
        Route::apiResource('coaches', Admin\CoachController::class)->except('destroy');
        Route::patch('/coaches/{coach}/status', [Admin\CoachController::class, 'updateStatus']);
    });
    Route::controller(Admin\ImportController::class)->middleware('may:import')->prefix('imports')->group(function () {
        Route::get('/', 'index');
        Route::get('/template', 'template');
        Route::post('/', 'check');
        Route::post('/{import}/step', 'step');
        Route::post('/{import}/invite', 'invite');
        Route::post('/{import}/undo', 'undo');
    });

    // Classes and trials and their dates
    Route::middleware('may:schedule')->group(function () {
        Route::apiResource('programmes', Admin\ProgrammeController::class)->except('destroy');
        Route::patch('/programmes/{programme}/status', [Admin\ProgrammeController::class, 'updateStatus']);
        Route::controller(Admin\CalendarController::class)->prefix('calendar')->group(function () {
            Route::get('/', 'index');
            Route::get('/{session}', 'show');
            Route::put('/{session}', 'update');
            Route::post('/{session}/cancel', 'cancel');
        });
    });

    // Who is booked, and the way from a trial to the membership
    Route::middleware('may:bookings')->group(function () {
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
        Route::post('/programmes/{programme}/players', [Admin\ProgrammeController::class, 'addPlayer']);
        Route::delete('/programmes/{programme}/players/{player}', [Admin\ProgrammeController::class, 'removePlayer']);
        Route::get('/players/{player}/journey', [Admin\PlayerController::class, 'journey']);
        Route::post('/players/{player}/another-trial', [Admin\PlayerController::class, 'allowTrial']);
        Route::patch('/players/{player}/offers/{offer}', [Admin\PlayerController::class, 'updateOffer']);
    });

    // Members and money
    Route::controller(Admin\MembershipController::class)->middleware('may:members')->group(function () {
        Route::get('/memberships', 'index');
        Route::get('/players/{player}/membership', 'show');
        Route::post('/players/{player}/membership', 'store');
        Route::patch('/memberships/{membership}', 'update');
        Route::post('/memberships/{membership}/change', 'change');
        Route::post('/memberships/{membership}/cancel', 'cancel');
        Route::post('/memberships/{membership}/keep', 'keep');
    });
    Route::controller(Admin\PaymentController::class)->middleware('may:payments')->prefix('payments')->group(function () {
        Route::get('/', 'index');
        Route::post('/{payment}/paid', 'paid');
        Route::post('/{payment}/refund', 'refund');
        Route::post('/{payment}/cancel', 'cancel');
    });
    Route::middleware('may:plans')->group(function () {
        Route::apiResource('plans', Admin\PlanController::class)->only('index', 'store', 'update');
        Route::patch('/plans/{plan}/status', [Admin\PlanController::class, 'updateStatus']);
    });
    Route::get('/reports', [Admin\ReportController::class, 'show'])->middleware('may:reports');
    foreach (['members', 'bookings', 'payments'] as $list) {
        Route::get("/export/{$list}", [Admin\ReportController::class, 'export'])->defaults('list', $list)->middleware("may:{$list}");
    }

    // From the website: requests for a free session and memberships sold
    Route::apiResource('session-requests', Admin\SessionRequestController::class)->only('index', 'update')->middleware('may:requests');
    Route::apiResource('orders', Admin\OrderController::class)->only('index', 'show', 'update')->middleware('may:orders');

    // News in the app, the texts, and the forms on other websites
    Route::middleware('may:news')->group(function () {
        Route::apiResource('banners', Admin\BannerController::class)->except('show');
        Route::post('/banners/{banner}/image', [Admin\BannerController::class, 'image']);
        Route::get('/announcements', [Admin\AnnouncementController::class, 'index']);
        Route::post('/announcements', [Admin\AnnouncementController::class, 'store']);
    });
    Route::controller(Admin\ContentController::class)->middleware('may:content')->prefix('content')->group(function () {
        Route::get('/', 'index');
        Route::put('/contact', 'updateContact');
        Route::put('/pages/{slug}', 'updatePage')->whereIn('slug', Page::SLUGS);
    });
    Route::controller(Admin\ApiKeyController::class)->middleware('may:forms')->prefix('api-keys')->group(function () {
        Route::get('/', 'index');
        Route::post('/', 'store');
        Route::put('/{key}', 'update');
        Route::post('/{key}/renew', 'renew');
        Route::post('/{key}/revoke', 'revoke');
    });

    Route::controller(Admin\ListController::class)->middleware('may:lists')->whereIn('list', ['sports', 'locations'])->group(function () {
        Route::get('/{list}', 'index');
        Route::post('/{list}', 'store');
        Route::put('/{list}/{id}', 'update')->whereNumber('id');
    });
});
