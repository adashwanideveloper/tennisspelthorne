<?php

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
    Route::get('/{page}', 'page')->whereIn('page', array_keys(SiteController::PAGES))->name('page');
});

// Addresses of the old website, so existing links and search results keep working.
Route::redirect('/product/{slug}', '/membership/{slug}', 301);

Route::post('/stripe/webhook', StripeWebhookController::class);
