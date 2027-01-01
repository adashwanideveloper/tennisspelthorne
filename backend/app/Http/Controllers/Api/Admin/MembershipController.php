<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\Level;
use App\Enums\MembershipState;
use App\Enums\PaymentMethod;
use App\Enums\Section;
use App\Http\Resources\BookingResource;
use App\Http\Resources\MembershipResource;
use App\Http\Resources\PaymentResource;
use App\Models\Membership;
use App\Models\MembershipPlan;
use App\Models\Payment;
use App\Models\Player;
use App\Models\Programme;
use App\Services\Memberships;
use App\Services\Notices;
use App\Services\Payments;
use App\Services\Shop;
use App\Support\ApiError;
use App\Support\Money;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** The permanent members, and what the club can do for them. */
class MembershipController
{
    public function __construct(private Memberships $memberships, private Payments $payments, private Shop $shop) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate(['state' => ['nullable', Rule::enum(MembershipState::class)], 'plan_id' => ['nullable', 'integer'], 'per_page' => ['nullable', 'integer', 'between:1,100']]);

        return MembershipResource::collection(self::filtered($request)->with(MembershipResource::WITH)->paginate($request->integer('per_page', 20)));
    }

    /** The same filters for the list and the export. */
    public static function filtered(Request $request)
    {
        $state = MembershipState::tryFrom((string) $request->query('state'));

        return Membership::search($request->query('search'))
            ->when($state, fn ($query) => $query->inState($state))
            ->when($request->query('plan_id'), fn ($query, $id) => $query->where('membership_plan_id', $id))
            ->orderByDesc('id');
    }

    /** Everything about one player: the plan, the classes that fit, payments and bookings. */
    public function show(Player $player): JsonResponse
    {
        return $this->page($player);
    }

    /** Gives a player a plan, or renews it: paid at the club now, or with a link to pay online. */
    public function store(Request $request, Player $player, Notices $notices): JsonResponse
    {
        $data = $request->validate([
            'plan_id' => ['required', 'integer', 'exists:membership_plans,id'],
            'programme_id' => ['nullable', 'integer', Rule::exists('programmes', 'id')->where('kind', 'class')->where('weekly', true)->where('is_active', true)],
            'level' => ['nullable', Rule::enum(Level::class)],
            'starts_on' => ['nullable', 'date_format:Y-m-d', 'after:-1 year', 'before:+1 year'],
            'method' => ['required', Rule::in(['request', ...PaymentMethod::OFFLINE])],
            'reference' => ['nullable', 'string', 'max:120'],
        ], ['plan_id.*' => 'Please choose a plan.', 'programme_id.*' => 'Please choose a weekly class.', 'method.*' => 'Please choose how the plan is paid.', 'starts_on.*' => 'Please choose a day within a year from now.']);

        if (! $player->is_active) {
            throw new ApiError('inactive', 'This player is deactivated. Activate the player first.', 409);
        }
        if ($player->membership?->auto_renews && $player->membership->isRunning()) {
            throw new ApiError('renews', 'This membership renews by itself. Cancel it first, or change the plan.', 409);
        }

        $plan = MembershipPlan::findOrFail($data['plan_id']);
        $programme = isset($data['programme_id']) ? Programme::with('coach.user')->find($data['programme_id']) : null;
        $startsOn = isset($data['starts_on']) ? CarbonImmutable::parse($data['starts_on']) : null;
        $isRequest = $data['method'] === 'request';
        if ($startsOn && $plan->lastDayFrom($startsOn)->lt(Membership::today())) {
            throw ValidationException::withMessages(['starts_on' => 'This period is already over. Please choose a later day.']);
        }

        DB::transaction(function () use ($notices, $player, $plan, $programme, $startsOn, $isRequest, $data) {
            $payment = $this->payments->forPlan($player, $plan, $programme, $startsOn, $isRequest);

            if (! $isRequest) {
                $this->payments->settle($payment, PaymentMethod::from($data['method']), $data['reference'] ?? null);
                if (isset($data['level'])) {
                    $player->membership()->first()->update(['level' => $data['level']]);
                }

                return;
            }

            $online = $this->payments->enabled();
            $notices->send(
                $notices->parentOf($player), 'payment', "Your payment for {$player->first_name}'s membership",
                'Please pay '.Money::show($plan->price_pence)." for the {$plan->name}".($online ? ' in the app or with the button below.' : ' at the club.').' The membership starts when your payment has arrived.',
                '/payments', ['Payment ID' => $payment->code, 'Plan' => $plan->name], $online ? ['Pay now', route('site.payment', $payment->token)] : null,
            );
        });

        return $this->page($player);
    }

    public function update(Request $request, Membership $membership): JsonResponse
    {
        $data = $request->validate([
            'level' => ['nullable', Rule::enum(Level::class)],
            'ends_on' => ['required', 'date_format:Y-m-d', 'after_or_equal:'.$membership->starts_on->toDateString()],
        ], ['ends_on.*' => 'Please choose a day after the start.']);

        if ($membership->auto_renews && $data['ends_on'] !== $membership->ends_on->toDateString()) {
            throw new ApiError('renews', 'Stripe takes the payments of this membership, so its end date cannot be changed here.', 409);
        }

        $membership->update($data);

        return $this->page($membership->player);
    }

    public function change(Request $request, Membership $membership): JsonResponse
    {
        $data = $request->validate(['plan_id' => ['required', 'integer', 'exists:membership_plans,id']], ['plan_id.*' => 'Please choose a plan.']);
        $this->memberships->changePlan($membership, MembershipPlan::findOrFail($data['plan_id']));

        return $this->page($membership->player);
    }

    public function cancel(Request $request, Membership $membership): JsonResponse
    {
        $data = $request->validate(['last_day' => ['required', 'date_format:Y-m-d', 'after_or_equal:'.Membership::today()->toDateString()]], ['last_day.*' => 'Please choose today or a later day.']);
        $this->memberships->cancel($membership, CarbonImmutable::parse($data['last_day']), byClub: true);

        return $this->page($membership->player);
    }

    public function keep(Membership $membership): JsonResponse
    {
        $this->memberships->keep($membership);

        return $this->page($membership->player);
    }

    private function page(Player $player): JsonResponse
    {
        $player = Player::with('guardian.user')->findOrFail($player->id);
        $bookings = $player->bookings()->join('club_sessions', 'club_sessions.id', '=', 'bookings.club_session_id')->select('bookings.*');
        $attended = fn (string $attendance) => $player->bookings()->live()->where('attendance', $attendance)->count();
        $seesBookings = request()->user()->may(Section::Bookings);

        // null = the role of this user does not include it.
        return response()->json(['data' => [
            ...$this->shop->page($player),
            'payments' => request()->user()->may(Section::Payments) ? PaymentResource::collection(Payment::where('player_id', $player->id)->with('player')->latest('id')->limit(50)->get()) : null,
            'bookings' => $seesBookings ? BookingResource::collection($bookings->with(BookingResource::WITH)->orderByDesc('club_sessions.starts_at')->limit(50)->get()) : null,
            'attendance' => $seesBookings ? ['present' => $attended('present'), 'absent' => $attended('absent')] : null,
        ]]);
    }
}
