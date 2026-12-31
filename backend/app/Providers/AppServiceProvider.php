<?php

namespace App\Providers;

use App\Services\Notices;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(Notices::class);
    }

    public function boot(): void
    {
        // Catches slow lazy loading and mistyped attributes while developing.
        Model::shouldBeStrict(! $this->app->isProduction());

        $tooMany = fn () => response()->json([
            'code' => 'too_many_tries',
            'message' => 'Too many tries. Please wait a minute and try again.',
        ], 429);

        $account = function (Request $request) {
            $name = $request->input('login') ?? $request->input('email');

            return is_string($name) ? mb_strtolower(trim($name)) : (string) $request->user()?->id;
        };

        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(180)->by($request->user()?->id ?: $request->ip())->response($tooMany));

        RateLimiter::for('login', fn (Request $request) => [
            Limit::perMinute(6)->by('login:'.$account($request).'|'.$request->ip())->response($tooMany),
            Limit::perMinute(60)->by('login:'.$request->ip())->response($tooMany),
        ]);

        // The forms on the website. These answers are pages, not JSON.
        RateLimiter::for('forms', fn (Request $request) => [
            // Booking takes a few steps: ask for a code, enter it, choose the player.
            Limit::perMinute($request->routeIs('site.book.store') ? 20 : 6)->by('forms:'.$request->route()?->getName().$request->ip())->response(fn () => back()->withInput()->with('problem', 'Too many tries. Please wait a minute and try again.')),
        ]);

        // The same forms inside other websites and through the API. Many visitors can share the address of a server.
        RateLimiter::for('embed', fn (Request $request) => $request->isMethod('post') ? Limit::perMinute(20)->by('embed:'.$request->ip()) : Limit::none());
        RateLimiter::for('form-api', fn (Request $request) => Limit::perMinute(60)->by('form-api:'.$request->ip())->response($tooMany));

        // Requests that send an email.
        RateLimiter::for('codes', fn (Request $request) => [
            Limit::perMinute(10)->by('codes:'.$request->ip())->response($tooMany),
            Limit::perHour(20)->by('codes:'.$account($request))->response($tooMany),
        ]);
    }
}
