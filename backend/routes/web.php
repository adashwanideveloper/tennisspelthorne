<?php

use App\Http\Controllers\Site\BookController;
use App\Http\Controllers\Site\EmbedController;
use App\Http\Controllers\Site\GoogleLoginController;
use App\Http\Controllers\Site\PaymentController;
use App\Http\Controllers\Site\SiteController;
use App\Http\Controllers\Site\StripeWebhookController;
use Illuminate\Support\Facades\Route;

/*
 * The public website. The Admin Panel at /admin is a set of files in public/admin.
 */

Route::controller(SiteController::class)->name('site.')->group(function () {
    Route::get('/', 'home')->name('home');
    Route::get('/group-coaching', 'coaching')->name('coaching');
    Route::post('/group-coaching', 'requestSession')->middleware('throttle:forms')->name('request-session');
    Route::get('/membership', 'membership')->name('membership');
    Route::get('/membership/{plan:slug}', 'plan')->name('plan');
    Route::post('/membership/{plan:slug}', 'buy')->middleware('throttle:forms')->name('buy');
    Route::get('/order/{token}', 'thanks')->name('thanks');
    Route::view('/delete-account', 'site.delete-account')->name('delete-account');
    Route::get('/{page}', 'page')->whereIn('page', array_keys(SiteController::PAGES))->name('page');
});

// Booking a free session, the timetable of the classes, and the page of each payment
Route::name('site.')->group(function () {
    Route::controller(BookController::class)->group(function () {
        Route::get('/book', 'index')->name('book');
        Route::get('/book/{session}', 'show')->whereNumber('session')->name('book.session');
        Route::post('/book/{session}', 'store')->whereNumber('session')->middleware('throttle:forms')->name('book.store');
        Route::get('/booked/{booking}', 'done')->middleware('signed')->name('booked');
        Route::get('/classes', 'classes')->name('classes');
    });
    Route::controller(PaymentController::class)->group(function () {
        Route::get('/payment/{payment:token}', 'show')->name('payment');
        Route::get('/payment/{payment:token}/open', 'open')->middleware('throttle:30,1')->name('payment.open');
        Route::match(['get', 'post'], '/payment/{payment:token}/demo', 'demo')->name('demo-payment');
    });
});

// The three forms inside other websites. They need a key, because cookies do not work there.
Route::middleware('form-key')->prefix('embed')->name('embed.')->group(function () {
    Route::match(['get', 'post'], '/enquiry', [EmbedController::class, 'enquiry'])->middleware('throttle:embed')->name('enquiry');
    Route::get('/membership', [EmbedController::class, 'plans'])->name('membership');
    Route::match(['get', 'post'], '/membership/{plan:slug}', [EmbedController::class, 'membership'])->middleware('throttle:embed')->name('plan');
    Route::get('/order/{token}', [SiteController::class, 'thanks'])->name('order');
    Route::get('/booking', [BookController::class, 'index'])->name('book');
    Route::get('/booking/{session}', [BookController::class, 'show'])->whereNumber('session')->name('book.session');
    Route::post('/booking/{session}', [BookController::class, 'store'])->whereNumber('session')->middleware('throttle:embed')->name('book.store');
    Route::get('/booked/{booking}', [BookController::class, 'done'])->middleware('signed')->name('booked');
});

// Login with Google for the app
Route::get('/login/google', [GoogleLoginController::class, 'start'])->name('login.google');
Route::get('/login/google/back', [GoogleLoginController::class, 'back'])->name('login.google.back');

// Addresses of the old website, so existing links and search results keep working.
Route::redirect('/product/{slug}', '/membership/{slug}', 301);

Route::post('/stripe/webhook', StripeWebhookController::class);
