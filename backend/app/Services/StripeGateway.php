<?php

namespace App\Services;

use App\Enums\BillingType;
use App\Models\MembershipPlan;
use App\Models\Payment;
use Carbon\CarbonInterface;
use Stripe\Checkout\Session;
use Stripe\StripeClient;

/**
 * Everything we ask of Stripe. People pay on Stripe's own page, so card details never reach this server.
 * Stripe needs no products set up: name, price and billing period are sent each time.
 */
class StripeGateway
{
    public function enabled(): bool
    {
        return filled(config('services.stripe.secret'));
    }

    public function checkout(Payment $payment, string $successUrl, string $cancelUrl): Session
    {
        $period = $payment->plan ? self::period($payment->plan->billing_type) : null;
        $metadata = ['payment' => $payment->code];

        return $this->client()->checkout->sessions->create(array_filter([
            'mode' => $period ? 'subscription' : 'payment',
            'line_items' => [[
                'quantity' => 1,
                'price_data' => array_filter([
                    'currency' => self::currency(),
                    'unit_amount' => $payment->amount_pence,
                    'product_data' => ['name' => $payment->description],
                    'recurring' => $period,
                ]),
            ]],
            'customer_email' => $payment->payer_email,
            'client_reference_id' => $payment->code,
            'metadata' => $metadata,
            ...($period ? ['subscription_data' => ['metadata' => $metadata]] : ['payment_intent_data' => ['metadata' => $metadata]]),
            'success_url' => $successUrl,
            'cancel_url' => $cancelUrl,
        ]), ['idempotency_key' => "payment-{$payment->token}-".md5(implode('|', [$successUrl, $cancelUrl, $payment->stripe_session_id, $payment->amount_pence, $payment->description]))]);
    }

    public function session(string $id): Session
    {
        return $this->client()->checkout->sessions->retrieve($id);
    }

    public function expire(string $sessionId): void
    {
        $this->client()->checkout->sessions->expire($sessionId);
    }

    /** The invoice of a subscription that this card payment was for. */
    public function invoiceOf(string $paymentIntent): ?string
    {
        return $this->client()->invoicePayments->all(['payment' => ['type' => 'payment_intent', 'payment_intent' => $paymentIntent]])->data[0]->invoice ?? null;
    }

    /** The next automatic payment is taken on this day. What is already paid stays paid. */
    public function nextPaymentOn(string $subscription, CarbonInterface $day): void
    {
        $this->client()->subscriptions->update($subscription, ['trial_end' => self::moment($day), 'proration_behavior' => 'none']);
    }

    /** Without a day, the subscription stops at once. */
    public function cancel(string $subscription, ?CarbonInterface $after = null): void
    {
        $after
            ? $this->client()->subscriptions->update($subscription, ['cancel_at' => self::moment($after->copy()->addDay()), 'proration_behavior' => 'none'])
            : $this->client()->subscriptions->cancel($subscription);
    }

    public function keep(string $subscription): void
    {
        $this->client()->subscriptions->update($subscription, ['cancel_at' => '']);
    }

    /** From the next payment on. */
    public function changePlan(string $subscription, MembershipPlan $plan): void
    {
        $stripe = $this->client();
        $item = $stripe->subscriptions->retrieve($subscription)->items->data[0]->id;
        $product = $stripe->products->create(['name' => $plan->name])->id;
        $stripe->subscriptions->update($subscription, [
            'items' => [['id' => $item, 'price_data' => ['currency' => self::currency(), 'product' => $product, 'unit_amount' => $plan->price_pence, 'recurring' => self::period($plan->billing_type)]]],
            'proration_behavior' => 'none',
        ]);
    }

    private static function period(BillingType $billing): ?array
    {
        return match ($billing) {
            BillingType::OneTime => null,
            BillingType::Monthly => ['interval' => 'month', 'interval_count' => 1],
            BillingType::Quarterly => ['interval' => 'month', 'interval_count' => 3],
            BillingType::Yearly => ['interval' => 'year', 'interval_count' => 1],
        };
    }

    private static function currency(): string
    {
        return strtolower(config('club.currency'));
    }

    /** Nine in the morning at the club. */
    private static function moment(CarbonInterface $day): int
    {
        return now()->parse($day->toDateString().' 09:00', config('club.timezone'))->getTimestamp();
    }

    private function client(): StripeClient
    {
        return new StripeClient(config('services.stripe.secret'));
    }
}
