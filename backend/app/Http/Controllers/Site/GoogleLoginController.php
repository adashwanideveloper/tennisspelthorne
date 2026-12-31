<?php

namespace App\Http\Controllers\Site;

use App\Services\Shop;
use App\Services\SocialLogin;
use App\Support\ApiError;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/** The app opens this in the browser, Google sends the person back, and the app opens again. */
class GoogleLoginController
{
    public function __construct(private SocialLogin $social) {}

    public function start(Request $request): RedirectResponse
    {
        $returnTo = Shop::safeLink($request->query('return_to'));
        $challenge = $request->query('challenge');
        abort_unless($this->social->hasGoogle() && $returnTo && is_string($challenge) && preg_match('/^[0-9a-f]{64}$/', $challenge), 404);

        return redirect()->away($this->social->googleUrl($returnTo, $challenge));
    }

    public function back(Request $request): RedirectResponse
    {
        $state = $this->social->readState($request->query('state'));
        abort_unless($state !== null, 422, 'The login took too long. Please go back to the app and try again.');
        $answer = fn (array $values) => redirect()->away($state['to'].(str_contains($state['to'], '?') ? '&' : '?').http_build_query($values));

        if (! is_string($request->query('code'))) {
            return $answer(['problem' => 'cancelled']);
        }

        try {
            return $answer(['ticket' => $this->social->ticket($this->social->googleUser($request->query('code')), $state['challenge'])]);
        } catch (ApiError $e) {
            return $answer(['problem' => $e->text]);
        } catch (\Exception $e) {
            report($e);

            return $answer(['problem' => 'The login with Google did not work. Please try again.']);
        }
    }
}
