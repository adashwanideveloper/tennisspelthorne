<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Mail\OrderMail;
use App\Models\Booking;
use App\Models\Membership;
use App\Models\MembershipPlan;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Player;
use App\Models\Programme;
use App\Models\Setting;
use App\Support\ApiError;
use App\Support\Money;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Stripe\Checkout\Session;
use Stripe\Event;
use Stripe\Exception\ApiErrorException;

/**
 * Every payment, online or at the club. Nothing becomes active before settle() has seen the money.
 */
class Payments
{
    public function __construct(private StripeGateway $stripe, private Memberships $memberships, private Accounts $accounts, private Notices $notices) {}

    /** Whether people can pay online, really or on the demo page. */
    public function enabled(): bool
    {
        return $this->stripe->enabled() || $this->isDemo();
    }

    /** A pretend payment page, for showing the platform before the club's Stripe keys are there. Never in production. */
    public function isDemo(): bool
    {
        return ! $this->stripe->enabled() && config('services.stripe.demo');
    }

    public function forPlan(Player $player, MembershipPlan $plan, ?Programme $programme = null, ?CarbonInterface $startsOn = null, bool $isRequest = false): Payment
    {
        $parent = $player->loadMissing('guardian.user')->guardian;

        // Someone who comes back to an unfinished payment goes on with the same one.
        $payment = Payment::where('player_id', $player->id)->whereNotNull('membership_plan_id')->whereNull('order_id')
            ->whereNull('stripe_invoice_id')->whereIn('status', [PaymentStatus::Pending, PaymentStatus::Failed])->latest('id')->first() ?? new Payment(['token' => Str::random(40)]);

        $payment->fill([
            'guardian_id' => $parent->id, 'player_id' => $player->id, 'payer_name' => $parent->user->name, 'payer_email' => $parent->user->email,
            'membership_plan_id' => $plan->id, 'programme_id' => $programme?->id, 'description' => "{$plan->name} for {$player->name}", 'amount_pence' => $plan->price_pence,
            'starts_on' => $startsOn, 'is_request' => $payment->is_request || $isRequest,
        ])->save();

        return $payment;
    }

    public function forOrder(Order $order): Payment
    {
        return $order->payment()->create([
            'token' => Str::random(40), 'payer_name' => $order->contact_name, 'payer_email' => $order->email, 'membership_plan_id' => $order->membership_plan_id,
            'description' => "{$order->plan_name} for {$order->name}", 'amount_pence' => $order->price_pence, 'starts_on' => $order->starts_on,
        ]);
    }

    public function forBooking(Booking $booking): Payment
    {
        $parent = $booking->player->loadMissing('guardian.user')->guardian;
        $session = $booking->session->loadMissing('programme');

        return $booking->payments()->whereIn('status', [PaymentStatus::Pending, PaymentStatus::Failed])->latest('id')->first() ?? $booking->payments()->create([
            'token' => Str::random(40), 'guardian_id' => $parent->id, 'player_id' => $booking->player_id, 'payer_name' => $parent->user->name, 'payer_email' => $parent->user->email,
            'description' => mb_substr("{$session->programme->name}, {$session->when()}, {$booking->player->name}", 0, 200), 'amount_pence' => $booking->price_pence, 'is_request' => true,
        ]);
    }

    /**
     * The address of the page where the card is entered.
     *
     * @throws ApiErrorException
     */
    public function open(Payment $payment, string $successUrl, string $cancelUrl): string
    {
        if ($this->isDemo()) {
            return route('site.demo-payment', ['payment' => $payment->token, 'back' => $successUrl, 'cancel' => $cancelUrl]);
        }

        // Only one payment page at a time, so nobody pays twice.
        if ($payment->stripe_session_id) {
            $this->refresh($payment);
            if ($payment->isOpen()) {
                rescue(fn () => $this->stripe->expire($payment->stripe_session_id), report: false);
            } else {
                return $successUrl;
            }
        }

        $session = $this->stripe->checkout($payment->loadMissing('plan'), $successUrl, $cancelUrl);
        $payment->update(['stripe_session_id' => $session->id, 'status' => PaymentStatus::Pending]);

        return $session->url;
    }

    /** Asks Stripe, so the page after the payment is right even before the webhook arrives. */
    public function refresh(Payment $payment): void
    {
        if ($payment->isOpen() && $payment->stripe_session_id && $this->stripe->enabled()) {
            $this->finishSession($payment, $this->stripe->session($payment->stripe_session_id));
        }
    }

    public function handle(Event $event): void
    {
        $object = $event->data->object;

        match ($event->type) {
            'checkout.session.completed', 'checkout.session.async_payment_succeeded' => ($payment = Payment::where('stripe_session_id', $object->id)->first()) ? $this->finishSession($payment, $object) : null,
            'checkout.session.expired' => $this->closeSession($object->id),
            'checkout.session.async_payment_failed' => ($payment = Payment::where('stripe_session_id', $object->id)->first()) ? $this->fail($payment) : null,
            'invoice.paid', 'invoice.payment_failed' => $this->invoice($object, paid: $event->type === 'invoice.paid'),
            'customer.subscription.deleted' => $this->subscriptionEnded($object->id),
            'charge.refunded' => $object->refunded ? $this->refundedAtStripe($object) : null,
            default => null,
        };
    }

    /**
     * The money has arrived. This runs once for each payment, even when the webhook and the thank-you page come together.
     *
     * @param  CarbonInterface|null  $until  the last paid day, when Stripe says so
     */
    public function settle(Payment $payment, PaymentMethod $method, ?string $reference = null, ?CarbonInterface $until = null, ?string $subscription = null, ?string $customer = null, ?CarbonInterface $paidAt = null): bool
    {
        return DB::transaction(function () use ($payment, $method, $reference, $until, $subscription, $customer, $paidAt) {
            $mine = Payment::whereKey($payment->id)->whereNotIn('status', [PaymentStatus::Paid, PaymentStatus::Refunded])
                ->update(['status' => PaymentStatus::Paid, 'method' => $method, 'reference' => $reference, 'paid_at' => $paidAt ?? now()]);
            $payment->refresh();
            if (! $mine) {
                return false;
            }

            if ($order = $payment->order) {
                $player = $this->accounts->playerFromOrder($order);
                $order->update(['status' => OrderStatus::Active, 'paid_at' => $payment->paid_at, 'player_id' => $player->id]);
                $payment->update(['player_id' => $player->id, 'guardian_id' => $player->guardian_id]);
                $payment->setRelation('player', $player);
                DB::afterCommit(fn () => $this->announce($order));
            }

            if ($payment->plan && $payment->player) {
                $this->memberships->activate($payment, $until, $subscription, $customer);
            }

            if ($payment->booking) {
                $this->bookingPaid($payment);
            }

            return true;
        });
    }

    public function fail(Payment $payment, ?string $link = null): void
    {
        if (! Payment::whereKey($payment->id)->where('status', PaymentStatus::Pending)->update(['status' => PaymentStatus::Failed])) {
            return;
        }

        $payment->refresh();
        $payment->order?->update(['status' => OrderStatus::PaymentFailed]);

        if ($payment->player) {
            $this->notices->send(
                $this->notices->parentOf($payment->player), 'payment', 'A payment did not work', 'We could not take '.Money::show($payment->amount_pence)." for {$payment->description}. Nothing was charged. Please try again with this or another card.",
                '/payments', ['Payment ID' => $payment->code], button: ['Pay now', $link ?? route('site.payment', $payment->token)],
            );
        }
    }

    /** The club gives money back at the desk or by bank transfer. Card payments are refunded in the Stripe Dashboard. */
    public function refunded(Payment $payment): void
    {
        if (! Payment::whereKey($payment->id)->where('status', PaymentStatus::Paid)->update(['status' => PaymentStatus::Refunded, 'refunded_at' => now()])) {
            return;
        }

        $payment->refresh();
        if ($payment->booking?->paid_at) {
            $payment->booking->update(['paid_at' => null]);
        }
        if ($payment->player) {
            $this->notices->send($this->notices->parentOf($payment->player), 'payment', 'Your refund', Money::show($payment->amount_pence)." for {$payment->description} is on its way back to you.", '/payments', ['Payment ID' => $payment->code]);
        }
    }

    /** The club has the money already, so the card page must not take it again. */
    public function closePage(Payment $payment): void
    {
        if ($payment->stripe_session_id && $this->stripe->enabled()) {
            $this->refresh($payment);
            rescue(fn () => $this->stripe->expire($payment->stripe_session_id), report: false);
        }
    }

    /** Written down by mistake: the booking waits for its payment again. */
    public function undoBookingPayment(Booking $booking): void
    {
        $payment = $booking->payments()->where('status', PaymentStatus::Paid)->latest('id')->first();
        if ($payment?->method === PaymentMethod::Online) {
            throw new ApiError('paid_online', 'This was paid by card online. Refund it in the Stripe Dashboard and it updates here.', 409);
        }

        $payment?->update(['status' => PaymentStatus::Cancelled]);
        $booking->update(['paid_at' => null]);
    }

    /** No longer needed, for example because the booking is cancelled. */
    public function drop(Payment $payment): void
    {
        $sessionId = $payment->stripe_session_id;
        $dropped = Payment::whereKey($payment->id)->whereIn('status', [PaymentStatus::Pending, PaymentStatus::Failed])->update(['status' => PaymentStatus::Cancelled]);
        $payment->refresh();

        if ($dropped && $sessionId && $this->stripe->enabled()) {
            DB::afterCommit(fn () => rescue(fn () => $this->stripe->expire($sessionId), report: false));
        }
    }

    /** Emails the buyer and the club about the form on the website. A mail problem must not undo a paid order. */
    public function announce(Order $order): void
    {
        defer(function () use ($order) {
            rescue(fn () => Mail::to($order->email)->send(new OrderMail($order, forClub: false)));

            if ($club = Setting::contact()['email']) {
                rescue(fn () => Mail::to($club)->send(new OrderMail($order, forClub: true)));
            }
        }, always: true);
    }

    /** @return array<string, string> the lines of a receipt */
    public static function receiptFacts(Payment $payment): array
    {
        return array_filter([
            'Payment ID' => $payment->code,
            'Amount' => $payment->amount_pence > 0 ? Money::show($payment->amount_pence) : 'Free',
            'Paid by' => $payment->method?->label(),
            'Transaction ID' => $payment->reference,
            'Paid on' => $payment->paid_at?->setTimezone(config('club.timezone'))->format('j F Y'),
        ]);
    }

    private function finishSession(Payment $payment, Session $session): void
    {
        if (! in_array($session->payment_status, ['paid', 'no_payment_required'], true)) {
            return;
        }

        if ($session->invoice) {
            $payment->update(['stripe_invoice_id' => $session->invoice]);
        }
        $this->settle($payment, PaymentMethod::Online, $session->payment_intent ?? $session->invoice ?? $session->id, subscription: $session->subscription, customer: $session->customer);
        $payment->refresh();
    }

    /** Someone left the payment page. A payment the club asked for stays open. */
    private function closeSession(string $sessionId): void
    {
        $payment = Payment::where('stripe_session_id', $sessionId)->where('status', PaymentStatus::Pending)->first();

        if ($payment && ! $payment->is_request) {
            $payment->update(['status' => PaymentStatus::Cancelled]);
            $payment->order?->update(['status' => OrderStatus::Cancelled]);
        }
    }

    /** The automatic payments of a subscription, after the first one. */
    private function invoice(object $invoice, bool $paid): void
    {
        // Newer Stripe API versions moved the subscription into "parent".
        $subscription = $invoice->parent->subscription_details->subscription ?? $invoice->subscription ?? null;
        $amount = $paid ? $invoice->amount_paid : $invoice->amount_due;

        // The first invoice belongs to the payment page, and an empty one only moves the date.
        if (! $subscription || $invoice->billing_reason === 'subscription_create' || $amount === 0) {
            return;
        }

        $membership = Membership::where('stripe_subscription_id', $subscription)->with('player.guardian.user', 'plan', 'nextPlan')->first();
        if (! $membership) {
            return;
        }

        $player = $membership->player;
        $plan = $membership->nextPlan ?? $membership->plan;
        $payment = Payment::createOrFirst(['stripe_invoice_id' => $invoice->id], [
            'token' => Str::random(40), 'guardian_id' => $player->guardian_id, 'player_id' => $player->id, 'payer_name' => $player->guardian->user->name, 'payer_email' => $player->guardian->user->email,
            'membership_plan_id' => $plan->id, 'description' => "{$plan->name} for {$player->name}", 'amount_pence' => $amount, 'method' => PaymentMethod::Online,
        ]);

        if (! $paid) {
            $this->fail($payment, $invoice->hosted_invoice_url ?? null);

            return;
        }

        $end = $invoice->lines->data[0]->period->end ?? null;
        $until = $end ? CarbonImmutable::createFromTimestamp($end, config('club.timezone'))->subDay()->startOfDay() : null;
        $this->settle($payment, PaymentMethod::Online, $invoice->id, $until, $subscription);
    }

    /** Stopped in the Stripe Dashboard, or after too many failed tries. */
    private function subscriptionEnded(string $subscription): void
    {
        Membership::where('stripe_subscription_id', $subscription)->get()->each(fn (Membership $membership) => $membership->update([
            'stripe_subscription_id' => null, 'auto_renews' => false,
            ...($membership->cancelled_at ? [] : ['cancelled_at' => now(), 'last_day' => $membership->ends_on]),
        ]));
    }

    private function refundedAtStripe(object $charge): void
    {
        $payment = Payment::where('reference', $charge->payment_intent)->first();
        if (! $payment && $invoice = $charge->invoice ?? rescue(fn () => $this->stripe->invoiceOf($charge->payment_intent))) {
            $payment = Payment::where('stripe_invoice_id', $invoice)->first();
        }

        if ($payment) {
            $this->refunded($payment);
        }
    }

    private function bookingPaid(Payment $payment): void
    {
        $booking = $payment->booking->loadMissing('player', 'session.programme');

        // Whoever paid in the last second before the booking was cancelled gets the money back from the club.
        if (! $booking->is_live) {
            $this->notices->send($this->notices->parentOf($booking->player), 'payment', 'Your payment arrived after the booking was cancelled', 'Please contact the club. You will get your money back.', '/payments', self::receiptFacts($payment));

            return;
        }

        $booking->update(['paid_at' => $payment->paid_at]);
        $this->notices->send($this->notices->parentOf($booking->player), 'payment', 'Thank you for your payment', "{$payment->description} is paid.", "/booking/{$booking->id}", ['Booking ID' => $booking->code, ...self::receiptFacts($payment)]);
    }
}
