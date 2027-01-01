<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['key', 'value'])]
class Setting extends Model
{
    public const CONTACT_KEYS = ['contact_email', 'contact_phone', 'contact_address'];

    /** Where the app can be downloaded. Empty until it is in the stores. */
    public const APP_KEYS = ['app_ios', 'app_android'];

    protected $primaryKey = 'key';

    protected $keyType = 'string';

    public $incrementing = false;

    public $timestamps = false;

    /** @return array{email: ?string, phone: ?string, address: ?string} */
    public static function contact(): array
    {
        return static::group(self::CONTACT_KEYS, 'contact_');
    }

    /** @return array{ios: ?string, android: ?string} */
    public static function app(): array
    {
        return static::group(self::APP_KEYS, 'app_');
    }

    private static function group(array $keys, string $prefix): array
    {
        $values = static::whereIn('key', $keys)->pluck('value', 'key');

        return collect($keys)->mapWithKeys(fn (string $key) => [substr($key, strlen($prefix)) => $values[$key] ?? null])->all();
    }
}
