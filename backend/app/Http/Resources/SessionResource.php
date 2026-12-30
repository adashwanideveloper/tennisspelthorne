<?php

namespace App\Http\Resources;

use App\Models\ClubSession;
use App\Support\Money;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** One date of a class or trial. Date and times are local at the club, so a phone abroad shows them right. @mixin ClubSession */
class SessionResource extends JsonResource
{
    /** What to load, so a long list needs only a few queries. */
    public const WITH = ['programme.sport', 'location', 'coach.user'];

    public function toArray(Request $request): array
    {
        $programme = $this->programme;

        return [
            'id' => $this->id,
            'programme_id' => $programme->id,
            'kind' => $programme->kind,
            'name' => $programme->name,
            'description' => $programme->description,
            'sport' => $programme->sport->only('id', 'name'),
            'location' => $this->location->only('id', 'name', 'address'),
            'coach' => $this->coach?->user->name,
            'coach_id' => $this->coach_id,
            'level' => $programme->level->label(),
            'ages' => $programme->ages(),
            'weekly' => $programme->weekly,
            'date' => $this->held_on->format('Y-m-d'),
            'times' => $this->times(),
            'starts_at' => $this->starts_at->toIso8601String(),
            'capacity' => $this->capacity,
            'seats_taken' => $this->seats_taken,
            'seats_left' => $this->seatsLeft(),
            'free_left' => $this->freeLeft(),
            'price_pence' => $this->nextPrice(),
            'price' => $this->nextPrice() > 0 ? Money::show($this->nextPrice()) : ($programme->isTrial() ? 'Free' : 'Included'),
            'cancel_hours' => $programme->cancel_hours,
            'cancelled' => $this->cancelled_at !== null,
            'cancel_reason' => $this->cancel_reason,
            'is_over' => $this->ends_at->isPast(),
            'can_mark' => $this->isTodayOrPast() && $this->cancelled_at === null,
        ];
    }
}
