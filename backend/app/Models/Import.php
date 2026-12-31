<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/** One file with members from another system. */
#[Fillable(['file_name', 'path', 'total', 'processed', 'parents', 'players', 'memberships', 'skipped', 'undone_at'])]
class Import extends Model
{
    protected $attributes = ['path' => null, 'total' => 0, 'processed' => 0, 'parents' => 0, 'players' => 0, 'memberships' => 0, 'skipped' => 0, 'undone_at' => null];

    protected function casts(): array
    {
        return ['undone_at' => 'datetime', 'total' => 'integer', 'processed' => 'integer', 'parents' => 'integer', 'players' => 'integer', 'memberships' => 'integer', 'skipped' => 'integer'];
    }
}
