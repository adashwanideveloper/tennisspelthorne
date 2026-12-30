<?php

namespace App\Http\Resources;

use App\Models\Coach;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Coach */
class CoachResource extends JsonResource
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
            'qualification' => $this->qualification,
            'bio' => $this->bio,
            'is_active' => $this->user->is_active,
            'status' => $this->user->is_active ? 'Active' : 'Deactivated',
            'joined_on' => $this->created_at->format('Y-m-d'),
        ];
    }
}
