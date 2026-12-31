<?php

namespace App\Enums;

enum PaymentMethod: string
{
    case Online = 'online';
    case Cash = 'cash';
    case BankTransfer = 'bank_transfer';
    case CardAtClub = 'card_at_club';
    /** From the old system, or a plan that costs nothing. */
    case Other = 'other';

    /** What the club can write down itself. */
    public const OFFLINE = ['cash', 'bank_transfer', 'card_at_club', 'other'];

    public function label(): string
    {
        return match ($this) {
            self::Online => 'Card, online',
            self::Cash => 'Cash',
            self::BankTransfer => 'Bank transfer',
            self::CardAtClub => 'Card at the club',
            self::Other => 'Other',
        };
    }
}
