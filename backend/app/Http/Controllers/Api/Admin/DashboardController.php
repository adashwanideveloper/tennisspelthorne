<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\Attendance;
use App\Enums\MembershipState;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\Role;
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
use Illuminate\Http\JsonResponse;

class DashboardController
{
    private const AGE_GROUPS = ['Under 7' => [0, 6], '7 to 9' => [7, 9], '10 to 12' => [10, 12], '13 to 17' => [13, 17], '18 and over' => [18, 200]];

    public function __invoke(): JsonResponse
    {
        $monthStart = now(config('club.timezone'))->startOfMonth()->utc();
        $ages = Player::where('is_active', true)->get(['id', 'date_of_birth'])->map->age;
        $coaches = User::where('role', Role::Coach);
        $trials = fn () => Booking::live()->whereHas('session.programme', fn ($programme) => $programme->where('kind', 'trial'));
        $stages = Player::where('is_active', true)->toBase()->selectRaw('stage, count(*) as total')->groupBy('stage')->pluck('total', 'stage');

        return response()->json(['data' => [
            'parents' => [
                'active' => User::where('role', Role::Parent)->where('is_active', true)->count(),
                'new_this_month' => Guardian::where('created_at', '>=', $monthStart)->count(),
            ],
            'players' => [
                'active' => $ages->count(),
                'new_this_month' => Player::where('created_at', '>=', $monthStart)->count(),
            ],
            'coaches' => [
                'active' => (clone $coaches)->where('is_active', true)->count(),
                'inactive' => (clone $coaches)->where('is_active', false)->count(),
            ],
            'plans' => [
                'active' => MembershipPlan::where('is_active', true)->count(),
                'inactive' => MembershipPlan::where('is_active', false)->count(),
            ],
            'today' => SessionResource::collection(ClubSession::where('held_on', now(config('club.timezone'))->toDateString())->with(SessionResource::WITH)->withFreeCount()->orderBy('starts_at')->get()),
            'bookings' => [
                'next_week' => Booking::live()->whereHas('session', fn ($session) => $session->whereBetween('starts_at', [now(), now()->addWeek()]))->count(),
                'trials_booked' => $trials()->whereNull('attendance')->whereHas('session', fn ($session) => $session->upcoming())->count(),
                'to_mark' => ClubSession::goingAhead()->where('ends_at', '<', now())->whereHas('bookings', fn ($booking) => $booking->live()->whereNull('attendance'))->count(),
                'to_assess' => $trials()->where('attendance', Attendance::Present)->whereDoesntHave('assessment')->count(),
                'to_pay' => Booking::live()->where('price_pence', '>', 0)->whereNull('paid_at')->count(),
            ],
            'memberships' => collect(MembershipState::cases())->mapWithKeys(fn (MembershipState $state) => [$state->value => Membership::inState($state)->count()]),
            'payments' => [
                'received_this_month_pence' => (int) Payment::where('status', PaymentStatus::Paid)->where('paid_at', '>=', $monthStart)->sum('amount_pence'),
                'failed' => Payment::where('status', PaymentStatus::Failed)->count(),
            ],
            'website' => [
                'new_requests' => SessionRequest::where('status', 'new')->count(),
                'orders_to_arrange' => Order::where('status', OrderStatus::Requested)->count(),
            ],
            'stages' => collect(Stage::cases())->map(fn (Stage $stage) => ['stage' => $stage, 'label' => $stage->label(), 'count' => (int) ($stages[$stage->value] ?? 0)]),
            'age_groups' => collect(self::AGE_GROUPS)
                ->map(fn (array $range, string $label) => ['label' => $label, 'count' => $ages->filter(fn (int $age) => $age >= $range[0] && $age <= $range[1])->count()])
                ->values(),
            'newest_players' => AdminPlayerResource::collection(
                Player::with('sport', 'location', 'guardian.user')->latest()->latest('id')->limit(6)->get()
            ),
        ]]);
    }
}
