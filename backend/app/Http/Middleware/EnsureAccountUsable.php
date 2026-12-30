<?php

namespace App\Http\Middleware;

use App\Support\ApiError;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Use as `account:parent` or `account:parent,player`. Checks the role and that the account is still switched on. */
class EnsureAccountUsable
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! in_array($user->role->value, $roles, true)) {
            throw new ApiError('forbidden', 'You do not have access to this.', 403);
        }

        if (! $user->canUseAccount()) {
            $user->currentAccessToken()->delete();

            throw new ApiError('account_inactive', 'This account is switched off. Please contact the club.', 403);
        }

        return $next($request);
    }
}
