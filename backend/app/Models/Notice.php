<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/** A message in the app. */
#[Fillable(['user_id', 'kind', 'title', 'body', 'link', 'read_at'])]
class Notice extends Model
{
    protected function casts(): array
    {
        return ['read_at' => 'datetime'];
    }
}
