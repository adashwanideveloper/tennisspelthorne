<?php

use App\Http\Middleware\EnsureAccountUsable;
use App\Http\Middleware\EnsureFormKey;
use App\Http\Middleware\EnsureStaffMay;
use App\Http\Middleware\EnsureTermsAccepted;
use App\Http\Middleware\ForceJsonResponse;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\SubstituteBindings;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // A tunnel (ngrok) or web server on this same machine may say that the visitor used https.
        $middleware->trustProxies(at: ['127.0.0.1', '::1']);
        $middleware->prepend(ForceJsonResponse::class);
        $middleware->append(SecurityHeaders::class);
        $middleware->throttleApi();
        $middleware->preventRequestForgery(except: ['stripe/webhook', 'embed/*']);
        $middleware->alias(['account' => EnsureAccountUsable::class, 'terms' => EnsureTermsAccepted::class, 'form-key' => EnsureFormKey::class, 'may' => EnsureStaffMay::class]);
        // The role first, so nobody can find out which records exist.
        $middleware->prependToPriorityList(before: SubstituteBindings::class, prepend: EnsureAccountUsable::class);
        $middleware->prependToPriorityList(before: SubstituteBindings::class, prepend: EnsureStaffMay::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(fn (Request $request) => $request->is('api/*'));
    })->create();
