<?php

namespace App\Http\Resources;

use App\Models\Booking;
use Illuminate\Http\Request;

/** A booking as the coach and the club see it: with what matters on the court, and who to call. @mixin Booking */
class RosterResource extends BookingResource
{
    public const WITH = [...parent::WITH, 'assessment.files', 'assessment.coach.user', 'assessment.offer', 'player.guardian.user'];

    public function toArray(Request $request): array
    {
        $data = parent::toArray($request);
        $parent = $this->player->guardian->user;

        return [
            ...$data,
            'player' => [
                ...$data['player'],
                ...$this->player->only('experience', 'emergency_name', 'emergency_relationship', 'emergency_phone'),
                'status' => $this->player->status(),
                'parent' => $parent->only('name', 'mobile', 'email'),
            ],
            'assessment' => $this->assessment ? new AssessmentResource($this->assessment, withFiles: true) : null,
        ];
    }
}
