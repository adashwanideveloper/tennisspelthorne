<?php

namespace App\Services;

use App\Enums\BillingType;
use App\Enums\OrderStatus;
use App\Mail\OrderMail;
use App\Models\Order;
use App\Models\Setting;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Mail;
use Stripe\Checkout\Session;
use Stripe\Event;
use Stripe\StripeClient;

/**
 * Takes payment on Stripe's own page, so card details never reach this server.
 * Stripe needs no products set up: name, price and billing period are sent with each order.
 */
class Payments
{
    public function enabled(): bool
    {
        return filled(config('services.stripe.secret'));
    }

    /** Returns the address of Stripe's payment page. */
    public function start(Order $order): string
    {
        $period = match ($order->billing_type) {
            BillingType::OneTime => null,
            BillingType::Monthly => ['interval' => 'month', 'interval_count' => 1],
            BillingType::Quarterly => ['interval' => 'month', 'interval_count' => 3],
            BillingType::Yearly => ['interval' => 'year', 'interval_count' => 1],
        };
        $metadata = ['order' => $order->code];

        $session = $this->stripe()->checkout->sessions->create([
            'mode' => $period ? 'subscription' : 'payment',
            'line_items' => [[
                'quantity' => 1,
                'price_data' => array_filter([
                    'currency' => strtolower(config('club.currency')),
                    'unit_amount' => $order->price_pence,
                    'product_data' => ['name' => $order->plan_name],
                    'recurring' => $period,
                ]),
            ]],
            'customer_email' => $order->email,
            'client_reference_id' => $order->code,
            'metadata' => $metadata,
            ...($period ? ['subscription_data' => ['metadata' => $metadata]] : ['payment_intent_data' => ['metadata' => $metadata], 'customer_creation' => 'always']),
            'success_url' => route('site.thanks', $order->token),
            'cancel_url' => route('site.plan', ['plan' => $order->plan->slug, 'cancelled' => 1]),
        ], ['idempotency_key' => 'order-'.$order->token]);

        $order->update(['stripe_session_id' => $session->id]);

        return $session->url;
    }

    /** Asks Stripe about an order, so the thank-you page is right even before the webhook arrives. */
    public function refresh(Order $order): void
    {
        if ($order->status === OrderStatus::Pending && $order->stripe_session_id && $this->enabled()) {
            $this->finish($order, $this->stripe()->checkout->sessions->retrieve($order->stripe_session_id));
        }
    }

    public function handle(Event $event): void
    {
        $object = $event->data->object;

        switch ($event->type) {
            case 'checkout.session.completed':
            case 'checkout.session.async_payment_succeeded':
                if ($order = Order::where('stripe_session_id', $object->id)->first()) {
                    $this->finish($order, $object);
                }
                break;
            case 'checkout.session.expired':
                Order::where('stripe_session_id', $object->id)->where('status', OrderStatus::Pending)->update(['status' => OrderStatus::Cancelled]);
                break;
            case 'checkout.session.async_payment_failed':
                Order::where('stripe_session_id', $object->id)->where('status', OrderStatus::Pending)->update(['status' => OrderStatus::PaymentFailed]);
                break;
            case 'invoice.paid':
                $this->subscriptionOrder($object)?->where('status', OrderStatus::PaymentFailed)->update(['status' => OrderStatus::Active]);
                break;
            case 'invoice.payment_failed':
                $this->subscriptionOrder($object)?->where('status', OrderStatus::Active)->update(['status' => OrderStatus::PaymentFailed]);
                break;
            case 'customer.subscription.deleted':
                Order::where('stripe_subscription_id', $object->id)->update(['status' => OrderStatus::Cancelled]);
                break;
        }
    }

    private function finish(Order $order, Session $session): void
    {
        if (! in_array($session->payment_status, ['paid', 'no_payment_required'], true)) {
            return;
        }

        // The webhook and the thank-you page can arrive together. Only one of them changes the row and sends the emails.
        $changed = Order::whereKey($order->getKey())->whereIn('status', [OrderStatus::Pending, OrderStatus::Cancelled, OrderStatus::PaymentFailed])->whereNull('paid_at')->update([
            'status' => OrderStatus::Active,
            'paid_at' => now(),
            'stripe_customer_id' => $session->customer,
            'stripe_subscription_id' => $session->subscription,
        ]);
        $order->refresh();

        if ($changed) {
            $this->announce($order);
        }
    }

    /** Emails the buyer and the club. A mail problem must not undo a paid order. */
    public function announce(Order $order): void
    {
        rescue(fn () => Mail::to($order->email)->send(new OrderMail($order, forClub: false)));

        if ($club = Setting::contact()['email']) {
            rescue(fn () => Mail::to($club)->send(new OrderMail($order, forClub: true)));
        }
    }

    private function subscriptionOrder(object $invoice): ?Builder
    {
        // Newer Stripe API versions moved the subscription into "parent".
        $id = $invoice->parent->subscription_details->subscription ?? $invoice->subscription ?? null;

        return $id ? Order::where('stripe_subscription_id', $id) : null;
    }

    private function stripe(): StripeClient
    {
        return new StripeClient(config('services.stripe.secret'));
    }
}
