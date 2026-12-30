<?php

namespace App\Http\Resources;

use App\Models\Player;
use App\Services\PlayerPhotos;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Player */
class PlayerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'name' => $this->name,
            'date_of_birth' => $this->date_of_birth->format('Y-m-d'),
            'age' => $this->age,
            'gender' => $this->gender,
            'sport' => $this->sport?->only('id', 'name'),
            'location' => $this->location?->only('id', 'name'),
            'experience' => $this->experience,
            'emergency_name' => $this->emergency_name,
            'emergency_relationship' => $this->emergency_relationship,
            'emergency_phone' => $this->emergency_phone,
            'photo_url' => PlayerPhotos::url($this->resource),
            'joined_on' => $this->joined_on->format('Y-m-d'),
            'is_active' => $this->is_active,
            // The first stage of the journey. Trials and memberships add the later ones.
            'status' => $this->is_active ? 'Player Registered' : 'Deactivated',
            'has_login' => $this->user_id !== null,
        ];
    }
}
