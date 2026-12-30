<?php

namespace App\Models;

use App\Models\Concerns\HasCode;
use App\Models\Concerns\Searchable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['user_id', 'qualification', 'bio'])]
class Coach extends Model
{
    use HasCode, Searchable;

    protected $table = 'coaches';

    public static function codePrefix(): string
    {
        return 'COA';
    }

    public static function searchColumns(): array
    {
        return ['code', 'qualification', 'user.first_name', 'user.last_name', 'user.email', 'user.mobile'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
