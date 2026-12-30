<?php

namespace App\Models;

use App\Enums\Level;
use App\Enums\ProgrammeKind;
use App\Models\Concerns\Searchable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A class or beginner trial the club offers, once or every week. */
#[Fillable(['kind', 'name', 'description', 'sport_id', 'location_id', 'coach_id', 'level', 'age_min', 'age_max', 'capacity', 'weekly', 'starts_on', 'ends_on', 'start_time', 'duration_minutes', 'open_to', 'free_places', 'price_pence', 'booking_hours', 'cancel_hours', 'is_active'])]
class Programme extends Model
{
    use Searchable;

    protected $attributes = ['is_active' => true, 'open_to' => 'all', 'price_pence' => 0, 'booking_hours' => 2, 'cancel_hours' => 24, 'ends_on' => null, 'free_places' => null, 'description' => null, 'coach_id' => null];

    protected function casts(): array
    {
        return [
            'kind' => ProgrammeKind::class, 'level' => Level::class, 'weekly' => 'boolean', 'is_active' => 'boolean',
            'starts_on' => 'date:Y-m-d', 'ends_on' => 'date:Y-m-d',
            // Forms send numbers as text.
            'sport_id' => 'integer', 'location_id' => 'integer', 'coach_id' => 'integer', 'age_min' => 'integer', 'age_max' => 'integer', 'capacity' => 'integer',
            'duration_minutes' => 'integer', 'free_places' => 'integer', 'price_pence' => 'integer', 'booking_hours' => 'integer', 'cancel_hours' => 'integer',
        ];
    }

    public static function searchColumns(): array
    {
        return ['name', 'coach.user.first_name', 'coach.user.last_name'];
    }

    public function isTrial(): bool
    {
        return $this->kind === ProgrammeKind::Trial;
    }

    /** "Mondays" or "Mon 4 January 2027" */
    public function days(): string
    {
        return $this->weekly ? $this->starts_on->format('l').'s' : $this->starts_on->format('D j F Y');
    }

    /** "16:00 to 16:45" */
    public function times(): string
    {
        return $this->start_time.' to '.$this->starts_on->copy()->setTimeFromTimeString($this->start_time)->addMinutes($this->duration_minutes)->format('H:i');
    }

    public function ages(): string
    {
        return $this->age_max >= 99 ? "Age {$this->age_min} and over" : "Ages {$this->age_min} to {$this->age_max}";
    }

    public function sport(): BelongsTo
    {
        return $this->belongsTo(Sport::class);
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class);
    }

    public function sessions(): HasMany
    {
        return $this->hasMany(ClubSession::class);
    }

    /** Dates that are still to come. */
    public function coming(): HasMany
    {
        return $this->sessions()->goingAhead()->upcoming();
    }

    /** The players who come every week. */
    public function players(): BelongsToMany
    {
        return $this->belongsToMany(Player::class, 'enrolments')->withTimestamps();
    }
}
