<?php

namespace App\Models;

use App\Models\Concerns\HasCode;
use App\Models\Concerns\Searchable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A parent account. Called "parent" in the API; `Parent` cannot be a class name in PHP. */
#[Fillable(['user_id', 'telephone', 'address_line_1', 'address_line_2', 'town', 'county', 'postcode', 'notes'])]
class Guardian extends Model
{
    use HasCode, Searchable;

    public const ADDRESS_FIELDS = ['address_line_1', 'address_line_2', 'town', 'county', 'postcode'];

    public static function codePrefix(): string
    {
        return 'PAR';
    }

    public static function searchColumns(): array
    {
        return ['code', 'user.first_name', 'user.last_name', 'user.email', 'user.mobile', 'players.first_name'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function players(): HasMany
    {
        return $this->hasMany(Player::class);
    }
}
