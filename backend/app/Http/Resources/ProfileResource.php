<?php

namespace App\Http\Resources;

use App\Enums\Role;
use App\Models\Guardian;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** The signed-in person, as the app needs it. @mixin User */
class ProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $profile = [
            'role' => $this->role,
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'name' => $this->name,
        ];

        if ($this->role === Role::Player) {
            return [...$profile, 'player' => new PlayerResource($this->player->load('sport', 'location'))];
        }

        if ($this->role === Role::Coach) {
            return [...$profile, 'code' => $this->coach->code, 'email' => $this->email, 'mobile' => $this->mobile, 'has_password' => $this->password !== null, 'qualification' => $this->coach->qualification];
        }

        return [
            ...$profile,
            'code' => $this->guardian->code,
            'email' => $this->email,
            'pending_email' => $this->pending_email,
            'mobile' => $this->mobile,
            'telephone' => $this->guardian->telephone,
            ...$this->guardian->only(Guardian::ADDRESS_FIELDS),
            'has_password' => $this->password !== null,
            'terms_accepted' => $this->terms_accepted_at !== null,
            'status' => 'Account Active',
        ];
    }
}
