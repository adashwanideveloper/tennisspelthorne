<?php

namespace App\Models;

use App\Enums\Level;
use App\Models\Concerns\HasCode;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** The membership offer a child gets after an approved trial. */
#[Fillable(['player_id', 'assessment_id', 'level', 'expires_on'])]
class Offer extends Model
{
    use HasCode;

    protected function casts(): array
    {
        return ['level' => Level::class, 'expires_on' => 'date:Y-m-d'];
    }

    public static function codePrefix(): string
    {
        return 'OFR';
    }

    public function hasExpired(): bool
    {
        return $this->expires_on !== null && $this->expires_on->format('Y-m-d') < now(config('club.timezone'))->toDateString();
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }
}
