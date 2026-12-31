<?php

namespace App\Support;

use App\Http\Middleware\EnsureFormKey;

/** The same pages are shown on our website and inside others. In there, every link stays inside and carries the key. */
class SiteLink
{
    private const EMBEDDED = [
        'site.book' => 'embed.book', 'site.book.session' => 'embed.book.session', 'site.book.store' => 'embed.book.store',
        'site.membership' => 'embed.membership', 'site.plan' => 'embed.plan', 'site.buy' => 'embed.plan',
    ];

    public static function to(string $name, array $values = []): string
    {
        $keep = EnsureFormKey::keep();

        return $keep ? route(self::EMBEDDED[$name] ?? $name, [...$values, ...$keep]) : route($name, $values);
    }

    public static function layout(): string
    {
        return EnsureFormKey::keep() ? 'site.bare' : 'site.layout';
    }
}
