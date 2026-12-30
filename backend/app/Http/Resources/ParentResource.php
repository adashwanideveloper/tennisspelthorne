<?php

namespace App\Http\Resources;

use App\Models\Guardian;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Guardian */
class ParentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'first_name' => $this->user->first_name,
            'last_name' => $this->user->last_name,
            'name' => $this->user->name,
            'email' => $this->user->email,
            'mobile' => $this->user->mobile,
            'telephone' => $this->telephone,
            ...$this->resource->only(Guardian::ADDRESS_FIELDS),
            'notes' => $this->notes,
            'is_active' => $this->user->is_active,
            'status' => match (true) {
                ! $this->user->is_active => 'Deactivated',
                $this->user->email_verified_at === null => 'Not verified',
                default => 'Account Active',
            },
            'joined_on' => $this->created_at->format('Y-m-d'),
            'last_login_at' => $this->user->last_login_at?->toIso8601String(),
            'players_count' => $this->whenCounted('players'),
            'players' => PlayerResource::collection($this->whenLoaded('players')),
        ];
    }
}
