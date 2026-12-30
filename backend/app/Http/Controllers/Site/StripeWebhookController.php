<?php

namespace App\Http\Controllers\Site;

use App\Services\Payments;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Stripe\Exception\SignatureVerificationException;
use Stripe\Webhook;

/** Stripe calls this when something happens to a payment or a subscription. */
class StripeWebhookController
{
    public function __invoke(Request $request, Payments $payments): Response
    {
        $secret = config('services.stripe.webhook_secret');
        abort_if(blank($secret), 503, 'STRIPE_WEBHOOK_SECRET is not set.');

        try {
            // Proves the message really comes from Stripe.
            $event = Webhook::constructEvent($request->getContent(), (string) $request->header('Stripe-Signature'), $secret);
        } catch (SignatureVerificationException|\UnexpectedValueException) {
            abort(400);
        }

        $payments->handle($event);

        return response()->noContent();
    }
}
