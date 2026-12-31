<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/** Lets another website use our forms. Only a fingerprint of the key is stored. */
#[Fillable(['name', 'websites', 'key_hash', 'ends_with', 'revoked_at'])]
#[Hidden(['key_hash'])]
class ApiKey extends Model
{
    protected $attributes = ['websites' => null, 'uses' => 0, 'last_used_at' => null, 'revoked_at' => null];

    protected function casts(): array
    {
        return ['uses' => 'integer', 'last_used_at' => 'datetime', 'revoked_at' => 'datetime'];
    }

    public static function fingerprint(string $key): string
    {
        return hash('sha256', $key);
    }

    /** Gives this record a new key and returns it. It cannot be shown again. */
    public function renew(): string
    {
        $key = 'sct_'.Str::random(40);
        $this->fill(['key_hash' => self::fingerprint($key), 'ends_with' => substr($key, -4), 'revoked_at' => null])->save();

        return $key;
    }

    /** @return list<string> */
    public function websiteList(): array
    {
        return preg_split('/\s+/', trim((string) $this->websites), -1, PREG_SPLIT_NO_EMPTY);
    }

    public function allows(string $origin): bool
    {
        return $this->websiteList() === [] || in_array(mb_strtolower($origin), $this->websiteList(), true);
    }
}
