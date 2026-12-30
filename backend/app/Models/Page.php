<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/** Text shown inside the app, edited by the Admin. The slugs are fixed because the app links to them. */
#[Fillable(['slug', 'title', 'body'])]
class Page extends Model
{
    public const SLUGS = ['terms', 'privacy', 'about', 'contact'];

    /** Stored with each acceptance, so we know which text a parent agreed to. */
    public static function termsVersion(): string
    {
        return static::whereIn('slug', ['terms', 'privacy'])->max('updated_at') ?? 'none';
    }
}
