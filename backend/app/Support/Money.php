<?php

namespace App\Support;

use App\Enums\BillingType;

class Money
{
    /** 4400 becomes "£44", 4450 becomes "£44.50". */
    public static function show(int $pence): string
    {
        $symbol = ['GBP' => '£', 'EUR' => '€', 'USD' => '$'][config('club.currency')] ?? config('club.currency').' ';

        return $symbol.number_format($pence / 100, $pence % 100 === 0 ? 0 : 2);
    }

    public static function period(BillingType $billing): string
    {
        return match ($billing) {
            BillingType::OneTime => 'one payment',
            BillingType::Monthly => 'a month',
            BillingType::Quarterly => 'every 3 months',
            BillingType::Yearly => 'a year',
        };
    }
}
