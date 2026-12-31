<?php

namespace App\Enums;

/** The steps from registration to membership. */
enum Stage: string
{
    case Registered = 'registered';
    case Provisional = 'provisional';
    case Offered = 'offered';
    case Closed = 'closed';
    case Member = 'member';
    /** Was a member. */
    case Lapsed = 'lapsed';

    public function label(): string
    {
        return match ($this) {
            self::Registered => 'Player Registered',
            self::Provisional => 'Provisional Member',
            self::Offered => 'Membership Offered',
            self::Closed => 'Journey Closed',
            self::Member => 'Active Member',
            self::Lapsed => 'Membership Expired',
        };
    }
}
