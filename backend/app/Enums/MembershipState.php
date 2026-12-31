<?php

namespace App\Enums;

/** Worked out from the dates of a membership, see Membership::state(). */
enum MembershipState: string
{
    case Upcoming = 'upcoming';
    case Active = 'active';
    /** Runs out soon and has to be renewed. */
    case Due = 'due';
    /** The end date has passed and the payment is missing. */
    case Overdue = 'overdue';
    case Expired = 'expired';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Upcoming => 'Starts soon',
            self::Active => 'Active',
            self::Due => 'Renewal due',
            self::Overdue => 'Payment overdue',
            self::Expired => 'Expired',
            self::Cancelled => 'Cancelled',
        };
    }
}
