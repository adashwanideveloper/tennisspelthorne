<?php

namespace App\Enums;

enum OrderStatus: string
{
    /** Sent to Stripe, not paid yet. */
    case Pending = 'pending';
    /** Online payment is not set up: the club arranges payment itself. */
    case Requested = 'requested';
    case Active = 'active';
    case PaymentFailed = 'payment_failed';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Not paid',
            self::Requested => 'Payment to arrange',
            self::Active => 'Paid',
            self::PaymentFailed => 'Payment failed',
            self::Cancelled => 'Cancelled',
        };
    }
}
