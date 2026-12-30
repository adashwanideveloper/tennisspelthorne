<?php

namespace App\Services;

use App\Enums\Stage;
use App\Http\Resources\AssessmentResource;
use App\Http\Resources\BookingResource;
use App\Models\MembershipPlan;
use App\Models\Offer;
use App\Models\Player;
use App\Models\Programme;
use App\Support\Money;

/** Where a child is between registration and membership: the trial, its result and the offer that follows. */
class Journey
{
    public function of(Player $player, bool $forClub = false): array
    {
        $trial = $player->bookings()->whereHas('session.programme', fn ($programme) => $programme->where('kind', 'trial'))
            ->orderByDesc('is_live')->latest('id')->with(BookingResource::WITH)->first();
        $assessment = in_array($player->stage, [Stage::Offered, Stage::Closed, Stage::Member], true) || $forClub
            ? $player->assessments()->with('coach.user', 'offer', 'files')->latest('id')->first() : null;
        $offer = $player->stage === Stage::Offered ? $assessment?->offer : null;

        return [
            'player' => $player->only('id', 'code', 'name', 'first_name'),
            'stage' => $player->stage,
            'status' => $player->status(),
            'trial' => $trial ? new BookingResource($trial) : null,
            'assessment' => $assessment ? new AssessmentResource($assessment, withFiles: $forClub) : null,
            'offer' => $offer ? $this->offer($offer, $player) : null,
        ];
    }

    private function offer(Offer $offer, Player $player): array
    {
        return [
            'id' => $offer->id,
            'code' => $offer->code,
            'level' => $offer->level->label(),
            'expires_on' => $offer->expires_on?->format('Y-m-d'),
            'has_expired' => $offer->hasExpired(),
            'plans' => MembershipPlan::onSale()->get()->map(fn (MembershipPlan $plan) => [
                'id' => $plan->id, 'name' => $plan->name, 'price' => Money::show($plan->price_pence), 'period' => Money::period($plan->billing_type),
                'path' => route('site.plan', $plan->slug, absolute: false),
            ]),
            // The timings of the classes at this level and for this age.
            'classes' => Programme::where('kind', 'class')->where('is_active', true)->where('level', $offer->level)
                ->where('age_min', '<=', $player->age)->where('age_max', '>=', $player->age)
                ->where(fn ($query) => $query->whereNull('ends_on')->orWhere('ends_on', '>=', now()->toDateString()))
                ->with('location', 'coach.user')->orderBy('start_time')->get()
                ->map(fn (Programme $class) => ['id' => $class->id, 'name' => $class->name, 'days' => $class->days(), 'times' => $class->times(), 'location' => $class->location->name, 'coach' => $class->coach?->user->name]),
        ];
    }
}
