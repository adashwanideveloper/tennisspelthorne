<?php

namespace App\Services;

use App\Enums\BillingType;
use App\Enums\PaymentMethod;
use App\Enums\Stage;
use App\Http\Resources\MembershipResource;
use App\Http\Resources\PaymentResource;
use App\Models\Membership;
use App\Models\MembershipPlan;
use App\Models\Payment;
use App\Models\Player;
use App\Models\Programme;
use App\Support\ApiError;
use App\Support\Money;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Stripe\Exception\ApiErrorException;

/** What a family can buy for one child, and the way to the payment page. */
class Shop
{
    public function __construct(private Payments $payments, private Memberships $memberships) {}

    /** The membership screen of the app. */
    public function page(Player $player): array
    {
        $membership = $player->loadMissing('membership')->membership?->load(MembershipResource::WITH);
        $offer = $player->stage === Stage::Offered ? $this->memberships->offerOf($player) : null;
        $problem = $this->memberships->buyProblem($player);

        return [
            'player' => $player->only('id', 'code', 'name', 'first_name'),
            'stage' => $player->stage,
            'status' => $player->status(),
            'membership' => $membership ? new MembershipResource($membership) : null,
            'last_day_if_cancelled' => $membership && ! $membership->cancelled_at && $membership->isRunning() ? $this->memberships->lastDayIfCancelled($membership)->format('Y-m-d') : null,
            'offer' => $offer ? ['level' => $offer->level->label(), 'expires_on' => $offer->expires_on?->format('Y-m-d')] : null,
            'problem' => $problem,
            'pays_online' => $this->payments->enabled(),
            'is_demo' => $this->payments->isDemo(),
            'earliest_start' => Membership::today()->toDateString(),
            'latest_start' => Membership::today()->addMonths(2)->toDateString(),
            'plans' => MembershipPlan::onSale()->get()->map(fn (MembershipPlan $plan) => self::planFacts($plan)),
            'classes' => $this->classesFor($player)->map(fn (Programme $class) => MembershipResource::classFacts($class))->values(),
            'payments' => PaymentResource::collection($player->payments()->where('status', '!=', 'cancelled')->with('player')->latest('id')->limit(5)->get()),
        ];
    }

    public static function planFacts(MembershipPlan $plan): array
    {
        return [
            'id' => $plan->id, 'name' => $plan->name, 'price' => Money::show($plan->price_pence), 'price_pence' => $plan->price_pence, 'period' => Money::period($plan->billing_type),
            'features' => $plan->featureList(), 'session_limit' => $plan->session_limit, 'renews' => $plan->billing_type !== BillingType::OneTime,
            'path' => route('site.plan', $plan->slug, absolute: false),
        ];
    }

    /** Weekly classes for members at the right age. The recommended level comes first. */
    public function classesFor(Player $player): Collection
    {
        $level = $player->membership?->level ?? $this->memberships->offerOf($player)?->level;

        return Programme::where('kind', 'class')->where('weekly', true)->where('is_active', true)->where('open_to', 'members')
            ->where('age_min', '<=', $player->age)->where('age_max', '>=', $player->age)
            ->where(fn ($query) => $query->whereNull('ends_on')->orWhere('ends_on', '>=', Membership::today()->toDateString()))
            ->whereDoesntHave('players', fn ($players) => $players->whereKey($player->id))
            ->withCount('players')->with('location', 'coach.user')->orderBy('start_time')->get()
            ->filter(fn (Programme $class) => $class->players_count < $class->capacity)
            ->sortBy(fn (Programme $class) => $class->level === $level ? 0 : 1)->values();
    }

    /** @return Payment not paid yet, unless the plan costs nothing */
    public function choose(Player $player, array $input): Payment
    {
        if ($problem = $this->memberships->buyProblem($player)) {
            throw new ApiError('not_possible', $problem, 409);
        }

        $today = Membership::today();
        $data = Validator::make($input, [
            'plan_id' => ['required', 'integer', Rule::exists('membership_plans', 'id')->where('is_active', true)],
            'programme_id' => ['nullable', 'integer', Rule::in($this->classesFor($player)->modelKeys())],
            'starts_on' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:'.$today->toDateString(), 'before_or_equal:'.$today->addMonths(2)->toDateString()],
        ], [
            'plan_id.*' => 'Please choose a plan.', 'programme_id.in' => 'This class is full or no longer fits. Please choose another one.',
            'starts_on.*' => 'Please choose a day from today up to two months ahead.',
        ])->validate();

        $payment = $this->payments->forPlan(
            $player, MembershipPlan::findOrFail($data['plan_id']), isset($data['programme_id']) ? Programme::find($data['programme_id']) : null,
            isset($data['starts_on']) ? CarbonImmutable::parse($data['starts_on']) : null, isRequest: ! $this->payments->enabled(),
        );

        if ($payment->amount_pence === 0) {
            $this->payments->settle($payment, PaymentMethod::Other);
        }

        return $payment->refresh();
    }

    /**
     * The payment page for the app. $back is where the app opens again afterwards.
     *
     * @return string|null null when there is nothing to pay online
     */
    public function pageFor(Payment $payment, ?string $back): ?string
    {
        if (! $payment->isOpen() || ! $this->payments->enabled()) {
            return null;
        }

        $url = route('site.payment', array_filter(['payment' => $payment->token, 'app' => self::safeLink($back)]));

        try {
            return $this->payments->open($payment, $url, $url);
        } catch (ApiErrorException $e) {
            report($e);

            throw new ApiError('payment_provider', 'The payment page did not open. You have not been charged. Please try again in a few minutes.', 502);
        }
    }

    /** Only our own app may be opened from the payment page. */
    public static function safeLink(?string $link): ?string
    {
        foreach (config('club.app_links') as $start) {
            if ($link !== null && str_starts_with($link, $start)) {
                return $link;
            }
        }

        return null;
    }
}
