<?php

namespace App\Http\Middleware;

use App\Enums\Section;
use App\Support\ApiError;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Use as `may:bookings` on Admin routes. Reading needs "see", everything else "change".
 * `may:everything` is for Admins with full access only.
 */
class EnsureStaffMay
{
    public function handle(Request $request, Closure $next, string $section): Response
    {
        $role = $request->user()->staffRole;
        $allowed = $section === 'everything' ? $role?->is_full : $role?->allows(Section::from($section), change: ! $request->isMethodSafe());

        if (! $allowed) {
            throw new ApiError('no_access', 'Your role does not include this. Please ask an Admin of the club.', 403);
        }

        return $next($request);
    }
}
