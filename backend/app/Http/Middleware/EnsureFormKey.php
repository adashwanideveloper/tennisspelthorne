<?php

namespace App\Http\Middleware;

use App\Models\ApiKey;
use App\Support\ApiError;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** The forms on other websites need a key from the Admin Panel. It can be limited to the addresses of those websites. */
class EnsureFormKey
{
    public function handle(Request $request, Closure $next): Response
    {
        $value = $request->header('X-Api-Key') ?? $request->input('key');
        $key = is_string($value) ? ApiKey::where('key_hash', ApiKey::fingerprint($value))->whereNull('revoked_at')->first() : null;
        $origin = $request->is('api/*') ? $request->header('Origin') : null;

        if (! $key || ($origin && ! $key->allows($origin))) {
            $message = $key ? 'This key does not work on this website.' : 'This form needs a valid key. Please contact the club.';
            throw_if($request->is('api/*'), new ApiError('invalid_key', $message, $key ? 403 : 401));

            return response()->view('site.no-key', ['message' => $message], 401);
        }

        // Saved without events or a new "updated" time, so the list in the Admin Panel stays readable.
        ApiKey::whereKey($key->id)->toBase()->update(['uses' => $key->uses + 1, 'last_used_at' => now()]);
        app()->instance('form.key', $key);
        app()->instance('form.key.value', $value);

        $response = $next($request);
        if (! $request->is('api/*')) {
            $response->headers->set('Content-Security-Policy', 'frame-ancestors '.($key->websiteList() ? "'self' ".implode(' ', $key->websiteList()) : '*'));
        }

        return $response;
    }

    /** The name of the other website, for the lists in the Admin Panel. */
    public static function source(Request $request): ?string
    {
        return app()->bound('form.key') ? app('form.key')->name : null;
    }

    /** What every link and form inside another website has to pass on. */
    public static function keep(): array
    {
        return app()->bound('form.key.value') ? ['key' => app('form.key.value')] : [];
    }
}
