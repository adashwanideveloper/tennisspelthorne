<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\Attendance;
use App\Enums\MembershipState;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\Role;
use App\Enums\Section;
use App\Enums\Stage;
use App\Http\Resources\AdminPlayerResource;
use App\Http\Resources\SessionResource;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Guardian;
use App\Models\Membership;
use App\Models\MembershipPlan;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Player;
use App\Models\SessionRequest;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** What is going on at the club today, and what needs somebody. */
class DashboardController
{
    private const AGE_GROUPS = ['Under 7' => [0, 6], '7 to 9' => [7, 9], '10 to 12' => [10, 12], '13 to 17' => [13, 17], '18 and over' => [18, 200]];

    /** Every part needs its own permission, so null means: not for this role. */
    public function __invoke(Request $request): JsonResponse
    {
        $only = fn (Section $section, callable $facts) => $request->user()->may($section) ? $facts() : null;

        return response()->json(['data' => [
            'people' => $only(Section::People, $this->people(...)),
            'coaches' => $only(Section::Coaches, fn () => $this->activeAndNot(User::where('role', Role::Coach))),
            'plans' => $only(Section::Plans, fn () => $this->activeAndNot(MembershipPlan::query())),
            'today' => $only(Section::Schedule, fn () => SessionResource::collection(ClubSession::where('held_on', now(config('club.timezone'))->toDateString())->with(SessionResource::WITH)->withFreeCount()->orderBy('starts_at')->get())),
            'bookings' => $only(Section::Bookings, $this->bookings(...)),
            'memberships' => $only(Section::Members, fn () => collect(MembershipState::cases())->mapWithKeys(fn (MembershipState $state) => [$state->value => Membership::inState($state)->count()])),
            'payments' => $only(Section::Payments, fn () => [
                'received_this_month_pence' => (int) Payment::where('status', PaymentStatus::Paid)->where('paid_at', '>=', $this->monthStart())->sum('amount_pence'),
                'failed' => Payment::where('status', PaymentStatus::Failed)->count(),
            ]),
            'new_requests' => $only(Section::Requests, fn () => SessionRequest::where('status', 'new')->count()),
            'orders_to_arrange' => $only(Section::Orders, fn () => Order::where('status', OrderStatus::Requested)->count()),
        ]]);
    }

    private function people(): array
    {
        $ages = Player::where('is_active', true)->get(['id', 'date_of_birth'])->map->age;
        $stages = Player::where('is_active', true)->toBase()->selectRaw('stage, count(*) as total')->groupBy('stage')->pluck('total', 'stage');

        return [
            'parents' => ['active' => User::where('role', Role::Parent)->where('is_active', true)->count(), 'new_this_month' => Guardian::where('created_at', '>=', $this->monthStart())->count()],
            'players' => ['active' => $ages->count(), 'new_this_month' => Player::where('created_at', '>=', $this->monthStart())->count()],
            'stages' => collect(Stage::cases())->map(fn (Stage $stage) => ['stage' => $stage, 'label' => $stage->label(), 'count' => (int) ($stages[$stage->value] ?? 0)]),
            'age_groups' => collect(self::AGE_GROUPS)
                ->map(fn (array $range, string $label) => ['label' => $label, 'count' => $ages->filter(fn (int $age) => $age >= $range[0] && $age <= $range[1])->count()])
                ->values(),
            'newest' => AdminPlayerResource::collection(Player::with('sport', 'location', 'guardian.user')->latest()->latest('id')->limit(6)->get()),
        ];
    }

    private function bookings(): array
    {
        $trials = fn () => Booking::live()->whereHas('session.programme', fn ($programme) => $programme->where('kind', 'trial'));

        return [
            'next_week' => Booking::live()->whereHas('session', fn ($session) => $session->whereBetween('starts_at', [now(), now()->addWeek()]))->count(),
            'trials_booked' => $trials()->whereNull('attendance')->whereHas('session', fn ($session) => $session->upcoming())->count(),
            'to_mark' => ClubSession::goingAhead()->where('ends_at', '<', now())->whereHas('bookings', fn ($booking) => $booking->live()->whereNull('attendance'))->count(),
            'to_assess' => $trials()->where('attendance', Attendance::Present)->whereDoesntHave('assessment')->count(),
            'to_pay' => Booking::live()->where('price_pence', '>', 0)->whereNull('paid_at')->count(),
        ];
    }

    private function activeAndNot(Builder $query): array
    {
        return ['active' => (clone $query)->where('is_active', true)->count(), 'inactive' => (clone $query)->where('is_active', false)->count()];
    }

    private function monthStart(): CarbonInterface
    {
        return now(config('club.timezone'))->startOfMonth()->utc();
    }
}
