<?php

namespace App\Models;

use App\Models\Concerns\HasCode;
use App\Models\Concerns\Searchable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;

/** Someone who asked for a free session on the website. */
#[Fillable(['first_name', 'last_name', 'email', 'phone', 'programme', 'experience', 'days', 'message', 'heard_from', 'status', 'notes', 'source'])]
class SessionRequest extends Model
{
    use HasCode, Searchable;

    public const STATUSES = ['new', 'contacted', 'booked', 'closed'];

    protected $attributes = ['status' => 'new'];

    protected $appends = ['name'];

    public static function codePrefix(): string
    {
        return 'FRE';
    }

    public static function searchColumns(): array
    {
        return ['code', 'first_name', 'last_name', 'email', 'phone', 'programme'];
    }

    protected function name(): Attribute
    {
        return Attribute::get(fn () => "{$this->first_name} {$this->last_name}");
    }
}
