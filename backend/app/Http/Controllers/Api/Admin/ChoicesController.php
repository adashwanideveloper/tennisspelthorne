<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\ProgrammeKind;
use App\Models\Coach;
use App\Models\Location;
use App\Models\MembershipPlan;
use App\Models\Programme;
use App\Models\Sport;
use Illuminate\Http\JsonResponse;

/** The names behind the choices in filters and forms. Names only, so every user of the Admin Panel can have them. */
class ChoicesController
{
    public function __invoke(): JsonResponse
    {
        $names = fn (string $model) => $model::where('is_active', true)->orderBy('name')->get(['id', 'name']);

        return response()->json(['data' => [
            'sports' => $names(Sport::class),
            'locations' => $names(Location::class),
            'coaches' => Coach::with('user')->whereRelation('user', 'is_active', true)->orderBy('id')->get()->map(fn (Coach $coach) => ['id' => $coach->id, 'name' => $coach->user->name]),
            'plans' => MembershipPlan::orderByDesc('is_active')->orderBy('position')->get(['id', 'name']),
            'classes' => Programme::where('is_active', true)->where('kind', ProgrammeKind::Group)->orderBy('name')->orderBy('id')->get()
                ->map(fn (Programme $class) => ['id' => $class->id, 'name' => "{$class->name}, {$class->days()} {$class->times()}"]),
        ]]);
    }
}
