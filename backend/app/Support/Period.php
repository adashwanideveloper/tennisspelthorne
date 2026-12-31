<?php

namespace App\Support;

use Carbon\CarbonImmutable;

/** Days at the club, as moments in the database, which are in UTC. */
class Period
{
    public static function startOf(string $day, int $addDays = 0): string
    {
        return CarbonImmutable::parse($day, config('club.timezone'))->startOfDay()->addDays($addDays)->utc()->toDateTimeString();
    }
}
