<?php

namespace App\Http\Middleware;

use App\Support\ApiError;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Parents added by the Admin have not seen the terms yet, so they accept them on first login. */
class EnsureTermsAccepted
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()->terms_accepted_at === null) {
            throw new ApiError('terms_required', 'Please accept the terms and privacy policy to continue.', 403);
        }

        return $next($request);
    }
}
