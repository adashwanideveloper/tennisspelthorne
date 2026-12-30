<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** The player as the club sees it: adds the parent and the fields families do not see. */
class AdminPlayerResource extends PlayerResource
{
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'school_year' => $this->school_year,
            'legacy_membership_number' => $this->legacy_membership_number,
            'notes' => $this->notes,
            'parent' => $this->whenLoaded('guardian', fn () => [
                'id' => $this->guardian->id,
                'code' => $this->guardian->code,
                'name' => $this->guardian->user->name,
                'mobile' => $this->guardian->user->mobile,
                'email' => $this->guardian->user->email,
            ]),
        ];
    }
}
