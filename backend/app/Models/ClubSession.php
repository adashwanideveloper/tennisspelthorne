<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/** One date of a class or trial. */
#[Fillable(['programme_id', 'held_on', 'starts_at', 'ends_at', 'location_id', 'coach_id', 'capacity', 'cancelled_at', 'cancel_reason'])]
class ClubSession extends Model
{
    protected $attributes = ['seats_taken' => 0, 'cancelled_at' => null, 'cancel_reason' => null];

    protected function casts(): array
    {
        return ['capacity' => 'integer', 'coach_id' => 'integer', 'seats_taken' => 'integer', 'held_on' => 'date:Y-m-d', 'starts_at' => 'datetime', 'ends_at' => 'datetime', 'cancelled_at' => 'datetime'];
    }

    public function scopeUpcoming(Builder $query): void
    {
        $query->where('starts_at', '>', now());
    }

    public function scopeGoingAhead(Builder $query): void
    {
        $query->whereNull('cancelled_at');
    }

    public function seatsLeft(): int
    {
        return max(0, $this->capacity - $this->seats_taken);
    }

    /** "8 places left" */
    public function placesLeft(): string
    {
        $left = $this->seatsLeft();

        return $left === 0 ? 'Full' : $left.($left === 1 ? ' place' : ' places').' left';
    }

    /** What the next seat costs someone who is not a member: the first places of a trial are free. */
    public function nextPrice(): int
    {
        return ! $this->programme->isTrial() || $this->freeLeft() === 0 ? $this->programme->price_pence : 0;
    }

    /** Free places left, or null when this session has no such limit. Load many sessions with withFreeCount(). */
    public function freeLeft(): ?int
    {
        $free = $this->programme->free_places;

        if ($free === null || ! $this->programme->isTrial() || $this->programme->price_pence === 0) {
            return null;
        }

        $taken = $this->getAttributes()['free_count'] ?? $this->bookings()->live()->where('price_pence', 0)->count();

        return min($this->seatsLeft(), max(0, $free - $taken));
    }

    public function scopeWithFreeCount(Builder $query): void
    {
        $query->withCount(['bookings as free_count' => fn ($booking) => $booking->live()->where('price_pence', 0)]);
    }

    public function localStart(): Carbon
    {
        return $this->starts_at->copy()->setTimezone(config('club.timezone'));
    }

    /** "Monday 4 January at 16:00" */
    public function when(): string
    {
        return $this->localStart()->format('l j F \a\t H:i');
    }

    /** "16:00 to 16:45" */
    public function times(): string
    {
        return $this->localStart()->format('H:i').' to '.$this->ends_at->copy()->setTimezone(config('club.timezone'))->format('H:i');
    }

    /** From the morning of the day itself, so a coach can prepare the list. */
    public function isTodayOrPast(): bool
    {
        return $this->localStart()->startOfDay()->lte(now(config('club.timezone')));
    }

    public function programme(): BelongsTo
    {
        return $this->belongsTo(Programme::class);
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class);
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }
}
