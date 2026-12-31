<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A message the club has sent to many families. */
#[Fillable(['title', 'body', 'audience', 'programme_id', 'recipients'])]
class Announcement extends Model
{
    public function programme(): BelongsTo
    {
        return $this->belongsTo(Programme::class);
    }
}
