<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['key', 'value'])]
class Setting extends Model
{
    public const CONTACT_KEYS = ['contact_email', 'contact_phone', 'contact_address'];

    protected $primaryKey = 'key';

    protected $keyType = 'string';

    public $incrementing = false;

    public $timestamps = false;

    /** @return array<string, ?string> */
    public static function contact(): array
    {
        $values = static::whereIn('key', self::CONTACT_KEYS)->pluck('value', 'key');

        return collect(self::CONTACT_KEYS)
            ->mapWithKeys(fn (string $key) => [substr($key, strlen('contact_')) => $values[$key] ?? null])
            ->all();
    }
}
