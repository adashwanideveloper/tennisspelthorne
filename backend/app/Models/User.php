<?php

namespace App\Models;

use App\Enums\Role;
use App\Enums\Section;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

/**
 * One row per login, whatever the role. Role-specific details live in guardians, players and coaches.
 */
#[Fillable(['role', 'first_name', 'last_name', 'email', 'pending_email', 'mobile', 'email_verified_at', 'password', 'is_active', 'terms_accepted_at', 'terms_version', 'last_login_at', 'google_id', 'apple_id', 'invited_at', 'import_id', 'staff_role_id'])]
#[Hidden(['password'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory;

    protected $attributes = ['is_active' => true];

    protected function casts(): array
    {
        return [
            'role' => Role::class,
            'email_verified_at' => 'datetime',
            'terms_accepted_at' => 'datetime',
            'last_login_at' => 'datetime',
            'invited_at' => 'datetime',
            'is_active' => 'boolean',
            'password' => 'hashed',
        ];
    }

    protected function name(): Attribute
    {
        return Attribute::get(fn () => trim("{$this->first_name} {$this->last_name}"));
    }

    public function guardian(): HasOne
    {
        return $this->hasOne(Guardian::class);
    }

    public function player(): HasOne
    {
        return $this->hasOne(Player::class);
    }

    public function coach(): HasOne
    {
        return $this->hasOne(Coach::class);
    }

    /** Only for users of the Admin Panel. */
    public function staffRole(): BelongsTo
    {
        return $this->belongsTo(StaffRole::class);
    }

    /** Whether this user of the Admin Panel can see, or also change, a part of it. */
    public function may(Section $section, bool $change = false): bool
    {
        return $this->role === Role::Admin && $this->staffRole?->allows($section, $change);
    }

    /** Phones that get push notifications. */
    public function pushTokens(): HasMany
    {
        return $this->hasMany(PushToken::class);
    }

    public function notices(): HasMany
    {
        return $this->hasMany(Notice::class);
    }

    /**
     * Whether this login may be used right now. A child's login also depends on
     * the child's own record and on the parent account it belongs to.
     */
    public function canUseAccount(): bool
    {
        if (! $this->is_active) {
            return false;
        }

        if ($this->role === Role::Player) {
            return $this->player?->is_active && $this->player->guardian->user->is_active;
        }

        return true;
    }
}
