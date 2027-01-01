<?php

namespace App\Models;

use App\Enums\Section;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * What a user of the Admin Panel can see and change. Permissions are stored as {"bookings": "change", "plans": "see"}:
 * a section that is not in the list is closed, also one that is added later.
 */
#[Fillable(['name', 'permissions'])]
class StaffRole extends Model
{
    public const SEE = 'see';

    public const CHANGE = 'change';

    protected $attributes = ['permissions' => '{}', 'is_full' => false];

    protected function casts(): array
    {
        return ['permissions' => 'array', 'is_full' => 'boolean'];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    /** The one role with access to everything. It cannot be changed or deleted. */
    public static function full(): self
    {
        return self::firstWhere('is_full', true) ?? tap((new self(['name' => 'Admin']))->forceFill(['is_full' => true]))->save();
    }

    public function allows(Section $section, bool $change = false): bool
    {
        $level = $this->access()[$section->value] ?? null;

        return $change ? $level === self::CHANGE : $level !== null;
    }

    /** @return array<string, 'see'|'change'> */
    public function access(): array
    {
        return $this->is_full ? array_fill_keys(array_column(Section::cases(), 'value'), self::CHANGE) : $this->permissions;
    }
}
