<?php

namespace App\Http\Resources;

use App\Models\Booking;
use App\Services\PlayerPhotos;
use App\Support\Money;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Booking */
class BookingResource extends JsonResource
{
    public const WITH = ['session.programme.sport', 'session.location', 'session.coach.user', 'player', 'assessment'];

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'player' => ['id' => $this->player->id, 'code' => $this->player->code, 'name' => $this->player->name, 'first_name' => $this->player->first_name, 'age' => $this->player->age, 'photo_url' => PlayerPhotos::url($this->player)],
            'session' => new SessionResource($this->session),
            'status' => $this->status(),
            'attendance' => $this->attendance,
            'is_live' => (bool) $this->is_live,
            'is_weekly' => $this->is_weekly,
            'is_upcoming' => $this->isUpcoming(),
            'can_change' => $this->canChange(),
            'price_pence' => $this->price_pence,
            'price' => $this->price_pence > 0 ? Money::show($this->price_pence) : ($this->session->programme->isTrial() ? 'Free' : 'Included'),
            'owes_payment' => $this->owesPayment(),
            'has_result' => $this->assessment !== null,
            'cancelled_by' => $this->cancelled_by,
            'booked_at' => $this->created_at->toIso8601String(),
        ];
    }
}
