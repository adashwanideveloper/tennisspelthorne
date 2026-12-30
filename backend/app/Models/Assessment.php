<?php

namespace App\Models;

use App\Enums\Level;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/** What the coach thought of a child in a trial session. */
#[Fillable(['booking_id', 'player_id', 'coach_id', 'fitness', 'skill', 'coordination', 'stamina', 'discipline', 'learning', 'level', 'remarks', 'approved'])]
class Assessment extends Model
{
    /** Each gets 1 to 5 points. */
    public const MARKS = ['fitness' => 'Fitness', 'skill' => 'Skill', 'coordination' => 'Coordination', 'stamina' => 'Stamina', 'discipline' => 'Discipline', 'learning' => 'Learning ability'];

    protected function casts(): array
    {
        return [...array_fill_keys(array_keys(self::MARKS), 'integer'), 'approved' => 'boolean', 'level' => Level::class];
    }

    /** @return list<array{label: string, points: int}> */
    public function marks(): array
    {
        return collect(self::MARKS)->map(fn (string $label, string $mark) => ['label' => $label, 'points' => $this->{$mark}])->values()->all();
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class);
    }

    public function files(): HasMany
    {
        return $this->hasMany(AssessmentFile::class);
    }

    public function offer(): HasOne
    {
        return $this->hasOne(Offer::class);
    }
}
