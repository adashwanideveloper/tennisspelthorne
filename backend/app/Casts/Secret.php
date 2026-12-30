<?php

namespace App\Casts;

use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Crypt;

/** Stores a text encrypted with APP_KEY. When the database moves to another server, APP_KEY must move with it. */
class Secret implements CastsAttributes
{
    public function get(Model $model, string $key, mixed $value, array $attributes): ?string
    {
        // Demo data is not encrypted, because every laptop has its own APP_KEY.
        if ($value === null || ! str_starts_with($value, 'eyJ')) {
            return $value;
        }

        try {
            return Crypt::decryptString($value);
        } catch (DecryptException) {
            return 'Not readable: this server has a different APP_KEY than the one that saved it.';
        }
    }

    public function set(Model $model, string $key, mixed $value, array $attributes): ?string
    {
        return $value === null ? null : Crypt::encryptString($value);
    }
}
