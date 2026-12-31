<?php

namespace App\Models;

use App\Enums\Attendance;
use App\Models\Concerns\HasCode;
use App\Models\Concerns\Searchable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/** A player's seat in one session. Make and change it only through App\Services\Bookings, which keeps the seats right. */
#[Fillable(['club_session_id', 'player_id', 'is_live', 'price_pence', 'paid_at', 'is_weekly', 'attendance', 'attendance_at', 'cancelled_at', 'cancelled_by', 'reminded_at', 'source'])]
class Booking extends Model
{
    use HasCode, Searchable;

    protected $attributes = ['is_live' => true, 'price_pence' => 0, 'paid_at' => null, 'is_weekly' => false, 'attendance' => null, 'cancelled_at' => null, 'cancelled_by' => null, 'reminded_at' => null, 'source' => null];

    protected function casts(): array
    {
        return [
            'is_live' => 'boolean', 'is_weekly' => 'boolean', 'attendance' => Attendance::class,
            'paid_at' => 'datetime', 'attendance_at' => 'datetime', 'cancelled_at' => 'datetime', 'reminded_at' => 'datetime',
        ];
    }

    public static function codePrefix(): string
    {
        return 'BKG';
    }

    /** Trials have their own Trial Booking ID. */
    protected function ownPrefix(): string
    {
        return $this->session->programme->isTrial() ? 'TRL' : static::codePrefix();
    }

    public static function searchColumns(): array
    {
        return ['code', 'player.code', 'player.first_name', 'player.last_name', 'player.guardian.user.first_name', 'player.guardian.user.last_name', 'session.programme.name'];
    }

    public function scopeLive(Builder $query): void
    {
        $query->where('is_live', true);
    }

    /** What parents, coaches and the club see. */
    public function status(): string
    {
        $trial = $this->session->programme->isTrial();

        return match (true) {
            ! $this->is_live => 'Cancelled',
            $this->attendance === Attendance::Absent => 'Missed',
            $this->attendance === Attendance::Present && $trial => match ($this->assessment?->approved) {
                null => 'Assessment Pending', true => 'Approved', false => 'Not Approved',
            },
            $this->attendance === Attendance::Present => 'Attended',
            default => $trial ? 'Trial Place Reserved' : 'Booked',
        };
    }

    public function isUpcoming(): bool
    {
        return $this->is_live && $this->attendance === null && $this->session->starts_at->isFuture();
    }

    /** Whether the parent may still cancel or move it. */
    public function canChange(): bool
    {
        return $this->isUpcoming() && now()->lte($this->session->starts_at->copy()->subHours($this->session->programme->cancel_hours));
    }

    public function owesPayment(): bool
    {
        return $this->is_live && $this->price_pence > 0 && $this->paid_at === null;
    }

    public function session(): BelongsTo
    {
        return $this->belongsTo(ClubSession::class, 'club_session_id');
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function assessment(): HasOne
    {
        return $this->hasOne(Assessment::class);
    }
}
