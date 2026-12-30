<?php

namespace App\Http\Resources;

use App\Models\Programme;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** A class or trial as the club manages it. @mixin Programme */
class ProgrammeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            ...$this->resource->only('id', 'kind', 'name', 'description', 'sport_id', 'location_id', 'coach_id', 'level', 'age_min', 'age_max', 'capacity', 'weekly', 'start_time', 'duration_minutes', 'open_to', 'free_places', 'price_pence', 'booking_hours', 'cancel_hours', 'is_active'),
            'starts_on' => $this->starts_on->format('Y-m-d'),
            'ends_on' => $this->ends_on?->format('Y-m-d'),
            'sport' => $this->sport->name,
            'location' => $this->location->name,
            'coach' => $this->coach?->user->name,
            'level_name' => $this->level->label(),
            'ages' => $this->ages(),
            'days' => $this->days(),
            'times' => $this->times(),
            'status' => $this->is_active ? 'Active' : 'Switched off',
            'players_count' => $this->whenCounted('players'),
            'coming_count' => $this->whenCounted('coming'),
        ];
    }
}
