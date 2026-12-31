<?php

namespace App\Services;

use App\Enums\BillingType;
use App\Enums\MembershipState;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\Stage;
use App\Models\Membership;
use App\Models\MembershipPlan;
use App\Models\Offer;
use App\Models\Payment;
use App\Models\Player;
use App\Support\ApiError;
use App\Support\Money;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Stripe\Exception\ApiErrorException;

/** From the first payment to the last day: activating, renewing, changing, cancelling and running out. */
class Memberships
{
    public function __construct(private Bookings $bookings, private Notices $notices, private StripeGateway $stripe) {}

    /** Why a parent cannot buy or renew a plan for this child in the app, or null. */
    public function buyProblem(Player $player): ?string
    {
        $name = $player->first_name;

        if (! $player->is_active) {
            return "{$name}'s account is switched off. Please contact the club.";
        }

        if ($membership = $player->membership) {
            return match (true) {
                $membership->auto_renews && $membership->state() === MembershipState::Active && ! $membership->cancelled_at => "{$name}'s membership renews by itself.",
                $membership->cancelled_at !== null && $membership->isRunning() => "{$name}'s membership is cancelled. To go on, choose \"Keep membership\".",
                default => null,
            };
        }

        return match ($player->stage) {
            Stage::Offered => $this->offerOf($player)?->hasExpired() ? 'This offer has ended. Please contact the club.' : null,
            Stage::Member, Stage::Lapsed => null,
            Stage::Closed => 'Please contact the club about a membership.',
            Stage::Provisional => "{$name}'s trial comes first. After it, the coach recommends a level and you can choose a plan.",
            Stage::Registered => "Please book a free trial for {$name} first. After it, you can choose a plan.",
        };
    }

    public function offerOf(Player $player): ?Offer
    {
        return Offer::where('player_id', $player->id)->latest('id')->first();
    }

    /**
     * A plan has been paid: the player becomes a permanent member, or the membership is longer now.
     *
     * @param  CarbonInterface|null  $until  the last paid day, when Stripe says so
     */
    public function activate(Payment $payment, ?CarbonInterface $until = null, ?string $subscription = null, ?string $customer = null): Membership
    {
        $player = $payment->player;
        $plan = $payment->plan;
        $today = Membership::today();
        $membership = Membership::where('player_id', $player->id)->lockForUpdate()->first();
        $running = $membership?->isRunning() ?? false;
        $isNew = $membership === null;
        $oldSubscription = $membership?->stripe_subscription_id;

        $from = $running ? CarbonImmutable::parse($membership->ends_on->toDateString())->addDay() : $today;
        // The club may write down a plan that started some days ago. Online, a plan starts today or later.
        if ($payment->starts_on && ($from->lt($payment->starts_on) || (! $running && $payment->method !== PaymentMethod::Online))) {
            $from = CarbonImmutable::parse($payment->starts_on->toDateString());
        }
        $to = $until ? CarbonImmutable::parse($until->toDateString()) : $plan->lastDayFrom($from);

        $membership ??= new Membership(['player_id' => $player->id]);
        $membership->fill([
            'membership_plan_id' => $plan->id, 'plan_name' => $plan->name, 'price_pence' => $plan->price_pence, 'billing_type' => $plan->billing_type, 'session_limit' => $plan->session_limit,
            'level' => $membership->level ?? $this->offerOf($player)?->level ?? $payment->programme?->level,
            'starts_on' => $running ? $membership->starts_on : $from, 'ends_on' => $to, 'next_plan_id' => null, 'lapsed_at' => null,
            'auto_renews' => $subscription !== null, 'stripe_subscription_id' => $subscription, 'stripe_customer_id' => $customer ?? $membership->stripe_customer_id,
        ]);
        // Paying again after cancelling means the family stays. The payments during a notice period do not.
        if (! $running || $subscription !== $oldSubscription || $subscription === null) {
            $membership->fill(['cancelled_at' => null, 'last_day' => null]);
        }
        $membership->save();

        $payment->update(['period_from' => $from, 'period_to' => $to]);
        $player->update(['stage' => Stage::Member]);
        $player->setRelation('membership', $membership);

        if ($payment->programme) {
            $this->bookings->enrol($payment->programme, $player, notify: false);
        }
        $this->bookings->refillWeekly($player);

        DB::afterCommit(function () use ($subscription, $oldSubscription, $from, $to, $today) {
            if ($oldSubscription && $oldSubscription !== $subscription) {
                rescue(fn () => $this->stripe->cancel($oldSubscription));
            }
            // Someone who starts later, or renews early, is not charged again before the paid time is over.
            if ($subscription && $subscription !== $oldSubscription && $from->gt($today)) {
                rescue(fn () => $this->stripe->nextPaymentOn($subscription, $to->addDay()));
            }
        });

        $this->confirm($membership, $payment, $isNew || ! $running);

        return $membership;
    }

    /** What the parent is told before cancelling. */
    public function lastDayIfCancelled(Membership $membership): CarbonImmutable
    {
        $end = CarbonImmutable::parse($membership->ends_on->toDateString());
        $months = config('club.membership.notice_months');

        // The notice only matters where the club takes the next monthly payment by itself.
        if ($membership->auto_renews && $membership->billing_type === BillingType::Monthly && $months > 0) {
            $noticeEnds = Membership::today()->startOfMonth()->addMonthsNoOverflow($months)->endOfMonth()->startOfDay();
            while ($end->lt($noticeEnds)) {
                $end = $membership->plan->lastDayFrom($end->addDay());
            }
        }

        return $end->max(Membership::today());
    }

    public function cancel(Membership $membership, ?CarbonInterface $lastDay = null, bool $byClub = false): void
    {
        if ($membership->cancelled_at && ! $byClub) {
            throw new ApiError('cancelled', 'This membership is already cancelled.', 409);
        }
        if (! $membership->isRunning()) {
            throw new ApiError('over', 'This membership has already ended.', 409);
        }

        $lastDay = CarbonImmutable::parse(($lastDay ?? $this->lastDayIfCancelled($membership))->toDateString());

        if ($membership->stripe_subscription_id) {
            // First at Stripe: if that fails, nothing changes here and nobody is charged by surprise.
            $this->atStripe(fn () => $this->stripe->cancel($membership->stripe_subscription_id, $lastDay->gt(Membership::today()) ? $lastDay : null));
        }

        $membership->update(['cancelled_at' => now(), 'last_day' => $lastDay, 'next_plan_id' => null]);
        $player = $membership->player;
        $this->bookings->releaseClasses($player, after: $lastDay);
        $this->notices->send($this->notices->parentOf($player), 'membership', "{$player->first_name}'s membership is cancelled", "The last day is {$lastDay->format('l j F Y')}. Until then {$player->first_name} can come to all classes as before.", '/membership', ['Membership ID' => $membership->code, 'Plan' => $membership->plan_name, 'Last day' => $lastDay->format('j F Y')]);
    }

    /** The family changed its mind before the last day. */
    public function keep(Membership $membership): void
    {
        if (! $membership->cancelled_at || ! $membership->isRunning()) {
            throw new ApiError('not_cancelled', 'This membership is not cancelled, or it has already ended.', 409);
        }

        if ($membership->stripe_subscription_id) {
            $this->atStripe(fn () => $this->stripe->keep($membership->stripe_subscription_id));
        }

        $membership->update(['cancelled_at' => null, 'last_day' => null]);
        $this->bookings->refillWeekly($membership->player);
    }

    /** Another plan from the next payment on. */
    public function changePlan(Membership $membership, MembershipPlan $plan): void
    {
        if (! $membership->isRunning() || $membership->cancelled_at) {
            throw new ApiError('over', 'Only a running membership can change to another plan.', 409);
        }

        if ($membership->stripe_subscription_id) {
            if ($plan->billing_type !== $membership->billing_type) {
                throw new ApiError('other_billing', 'This plan is paid in a different rhythm. Please contact the club to change to it.', 409);
            }
            $this->atStripe(fn () => $this->stripe->changePlan($membership->stripe_subscription_id, $plan));
        }

        $membership->update(['next_plan_id' => $plan->id === $membership->membership_plan_id ? null : $plan->id]);
    }

    /** Reminders before the end date, a last one after it, and then the membership runs out. Safe to run as often as you like. */
    public function daily(): void
    {
        $today = Membership::today();

        Membership::whereNull('lapsed_at')->whereDate('ends_on', '<=', $today->addDays(config('club.membership.due_days')))
            ->with('player.guardian.user', 'plan', 'nextPlan')->get()
            ->each(fn (Membership $membership) => match ($membership->state()) {
                MembershipState::Due => $this->remind($membership, 'reminded_for'),
                MembershipState::Active => $membership->auto_renews && ! $membership->cancelled_at ? $this->remind($membership, 'reminded_for') : null,
                MembershipState::Overdue => $membership->cancelled_at ? null : $this->remind($membership, 'overdue_for'),
                MembershipState::Expired, MembershipState::Cancelled => $this->lapse($membership),
                default => null,
            });
    }

    private function remind(Membership $membership, string $column): void
    {
        // Whoever sets the date sends the message, so two runs at once do not remind twice.
        $end = $membership->ends_on;
        $mine = Membership::whereKey($membership->id)->where(fn ($query) => $query->whereNull($column)->orWhereDate($column, '!=', $end->toDateString()))->update([$column => $end]);
        if (! $mine) {
            return;
        }

        $name = $membership->player->first_name;
        $plan = $membership->nextPlan ?? $membership->plan;
        $price = Money::show($plan->price_pence);
        $on = $end->copy()->addDay()->format('l j F');
        [$title, $body] = match (true) {
            $column === 'overdue_for' => ["The payment for {$name}'s membership is missing", "The membership was paid until {$end->format('j F')}. Please pay {$price}, so {$name} keeps the place in the class."],
            $membership->auto_renews => ["{$name}'s membership renews soon", "{$price} for the {$plan->name} will be taken from your card on {$on}. You do not need to do anything."],
            default => ["{$name}'s membership ends soon", "It is paid until {$end->format('l j F')}. Renew it for {$price}, and {$name} keeps the place in the class."],
        };

        // The link in the email goes straight to the payment.
        $payments = app(Payments::class);
        $payment = $membership->auto_renews ? null : $payments->forPlan($membership->player, $plan, isRequest: true);
        $this->notices->send(
            $this->notices->parentOf($membership->player), 'membership', $title, $body, '/membership',
            ['Membership ID' => $membership->code, 'Plan' => $plan->name, 'Paid until' => $end->format('j F Y')],
            $payment && $payments->enabled() ? ["Pay {$price}", route('site.payment', $payment->token)] : null,
        );
    }

    private function lapse(Membership $membership): void
    {
        DB::transaction(function () use ($membership) {
            if (! Membership::whereKey($membership->id)->whereNull('lapsed_at')->update(['lapsed_at' => now()])) {
                return;
            }

            $player = $membership->player;
            $player->update(['stage' => Stage::Lapsed]);
            $this->bookings->releaseClasses($player);
            $payments = app(Payments::class);
            $player->payments()->whereNotNull('membership_plan_id')->whereIn('status', [PaymentStatus::Pending, PaymentStatus::Failed])->get()->each(fn (Payment $payment) => $payments->drop($payment));
            $this->notices->send($this->notices->parentOf($player), 'membership', "{$player->first_name}'s membership has ended", "The places in classes are free again. We would love to see {$player->first_name} back: you can start again in the app at any time.", '/membership', ['Membership ID' => $membership->code]);
        });
    }

    private function confirm(Membership $membership, Payment $payment, bool $starts): void
    {
        $player = $membership->player()->with('guardian.user')->first();
        $name = $player->first_name;
        $class = $payment->programme;
        $until = $membership->ends_on->format('j F Y');
        $parent = $this->notices->parentOf($player);
        $canLogIn = $parent->password !== null || $parent->last_login_at !== null;

        $this->notices->send(
            $parent, 'membership',
            $starts ? "{$name} is now a member" : "{$name}'s membership is renewed",
            implode(' ', array_filter([
                $starts ? "Welcome to the club, {$name}!" : 'Thank you.',
                $membership->auto_renews && ! $membership->cancelled_at ? "The membership is paid until {$until} and then renews by itself." : "The membership is paid until {$until}.",
                $class ? "{$name} comes to {$class->name}, {$class->days()} from {$class->times()}." : null,
                $canLogIn ? null : "Your account in our app is ready: choose \"Log in with a code\" and enter {$parent->email}.",
            ])),
            '/membership',
            [
                'Membership ID' => $membership->code, 'Plan' => $membership->plan_name, ...($class ? ['Class' => $class->name.($class->coach ? " with {$class->coach->user->name}" : '')] : []),
                ...Payments::receiptFacts($payment),
            ],
        );
    }

    private function atStripe(callable $change): void
    {
        try {
            $change();
        } catch (ApiErrorException $e) {
            report($e);

            throw new ApiError('payment_provider', 'The payment service did not answer, so nothing has changed. Please try again in a few minutes.', 502);
        }
    }
}
