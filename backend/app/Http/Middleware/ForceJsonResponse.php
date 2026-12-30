<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * This backend is a JSON API only, so every request is treated as wanting JSON.
 * Without it, a guest calling a protected route without an Accept header would be
 * redirected to a login page that does not exist.
 */
class ForceJsonResponse
{
    public function handle(Request $request, Closure $next): Response
    {
        $request->headers->set('Accept', 'application/json');

        return $next($request);
    }
}
