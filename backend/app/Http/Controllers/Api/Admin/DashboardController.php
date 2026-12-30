<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\Role;
use App\Http\Resources\AdminPlayerResource;
use App\Models\Guardian;
use App\Models\MembershipPlan;
use App\Models\Player;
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
            'age_groups' => collect(self::AGE_GROUPS)
                ->map(fn (array $range, string $label) => ['label' => $label, 'count' => $ages->filter(fn (int $age) => $age >= $range[0] && $age <= $range[1])->count()])
                ->values(),
            'newest_players' => AdminPlayerResource::collection(
                Player::with('sport', 'location', 'guardian.user')->latest()->latest('id')->limit(6)->get()
            ),
        ]]);
    }
}
