<?php

namespace App\Models;

use App\Enums\Gender;
use App\Enums\Role;
use App\Enums\Stage;
use App\Models\Concerns\HasCode;
use App\Models\Concerns\Searchable;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['guardian_id', 'user_id', 'first_name', 'last_name', 'date_of_birth', 'gender', 'sport_id', 'location_id', 'experience', 'school_year', 'emergency_name', 'emergency_relationship', 'emergency_phone', 'photo_path', 'legacy_membership_number', 'joined_on', 'is_active', 'notes', 'stage', 'import_id'])]
class Player extends Model
{
    use HasCode, HasFactory, Searchable;

    protected $attributes = ['is_active' => true, 'stage' => 'registered'];

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date:Y-m-d',
            'joined_on' => 'date:Y-m-d',
            'gender' => Gender::class,
            'is_active' => 'boolean',
            'stage' => Stage::class,
        ];
    }

    public static function codePrefix(): string
    {
        return 'PLY';
    }

    public static function searchColumns(): array
    {
        return ['code', 'first_name', 'last_name', 'guardian.user.first_name', 'guardian.user.last_name'];
    }

    protected function name(): Attribute
    {
        return Attribute::get(fn () => trim("{$this->first_name} {$this->last_name}"));
    }

    protected function age(): Attribute
    {
        return Attribute::get(fn () => $this->ageOn(now(config('club.timezone'))));
    }

    /** The age on a day at the club, for example the day of a session. */
    public function ageOn(CarbonInterface $day): int
    {
        [$year, $month, $date] = explode('-', $this->date_of_birth->format('Y-m-d'));

        return $day->year - (int) $year - ($day->format('md') < $month.$date ? 1 : 0);
    }

    /** The word shown next to a player everywhere. */
    public function status(): string
    {
        return $this->is_active ? $this->stage->label() : 'Deactivated';
    }

    /** A parent sees their own children, and a child only themselves. */
    public function scopeOf(Builder $query, User $user): void
    {
        $user->role === Role::Player ? $query->where('user_id', $user->id) : $query->whereHas('guardian', fn ($guardian) => $guardian->where('user_id', $user->id));
    }

    public function guardian(): BelongsTo
    {
        return $this->belongsTo(Guardian::class);
    }

    /** The child's own login, if the parent has switched one on. */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function sport(): BelongsTo
    {
        return $this->belongsTo(Sport::class);
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function membership(): HasOne
    {
        return $this->hasOne(Membership::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /** The weekly classes this player comes to. */
    public function programmes(): BelongsToMany
    {
        return $this->belongsToMany(Programme::class, 'enrolments')->withTimestamps();
    }

    public function assessments(): HasMany
    {
        return $this->hasMany(Assessment::class);
    }
}
