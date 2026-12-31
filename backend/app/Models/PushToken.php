<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/** One phone that gets notifications for an account. */
#[Fillable(['user_id', 'token'])]
class PushToken extends Model {}
