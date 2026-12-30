<?php

namespace App\Models;

use App\Enums\Gender;
use App\Models\Concerns\HasCode;
use App\Models\Concerns\Searchable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['guardian_id', 'user_id', 'first_name', 'last_name', 'date_of_birth', 'gender', 'sport_id', 'location_id', 'experience', 'school_year', 'emergency_name', 'emergency_relationship', 'emergency_phone', 'photo_path', 'legacy_membership_number', 'joined_on', 'is_active', 'notes'])]
class Player extends Model
{
    use HasCode, HasFactory, Searchable;

    protected $attributes = ['is_active' => true];

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date:Y-m-d',
            'joined_on' => 'date:Y-m-d',
            'gender' => Gender::class,
            'is_active' => 'boolean',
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
        return Attribute::get(function () {
            [$year, $month, $day] = explode('-', $this->date_of_birth->format('Y-m-d'));
            $today = now(config('club.timezone'));

            return $today->year - (int) $year - ($today->format('md') < $month.$day ? 1 : 0);
        });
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
}
