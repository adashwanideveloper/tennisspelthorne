<?php

namespace App\Http\Resources;

use App\Models\Membership;
use App\Models\Programme;
use App\Support\Money;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Membership */
class MembershipResource extends JsonResource
{
    public const WITH = ['player.guardian.user', 'player.programmes.coach.user', 'player.programmes.location', 'plan', 'nextPlan'];

    public function toArray(Request $request): array
    {
        $state = $this->state();

        return [
            'id' => $this->id,
            'code' => $this->code,
            'player' => $this->player->only('id', 'code', 'name', 'first_name'),
            'plan_id' => $this->membership_plan_id,
            'plan' => $this->plan_name,
            'price' => Money::show($this->price_pence),
            'period' => Money::period($this->billing_type),
            'state' => $state,
            'status' => $state->label(),
            'is_running' => $this->isRunning(),
            'level' => $this->level,
            'level_name' => $this->level?->label(),
            'starts_on' => $this->starts_on->format('Y-m-d'),
            'ends_on' => $this->ends_on->format('Y-m-d'),
            'auto_renews' => $this->auto_renews,
            'cancelled' => $this->cancelled_at !== null,
            'last_day' => $this->cancelled_at ? $this->finalDay()->format('Y-m-d') : null,
            'next_plan' => $this->nextPlan?->name,
            'session_limit' => $this->session_limit,
            'sessions_used' => $this->session_limit === null ? null : $this->sessionsUsed(Membership::today()),
            // The training batch, with its coach.
            'classes' => $this->player->programmes->map(fn (Programme $class) => self::classFacts($class))->values(),
        ];
    }

    public static function classFacts(Programme $class): array
    {
        return ['id' => $class->id, 'name' => $class->name, 'level' => $class->level->label(), 'days' => $class->days(), 'times' => $class->times(), 'location' => $class->location->name, 'coach' => $class->coach?->user->name];
    }
}
