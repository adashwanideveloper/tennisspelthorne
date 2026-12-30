<?php

namespace App\Support;

/**
 * Phone numbers are stored in one form (+447700900123) so the same number
 * typed as "07700 900123" is recognised as a duplicate.
 */
class Phone
{
    public const RULE = 'regex:/^\+?[0-9][0-9 ()\-]{8,22}$/';

    public static function normalise(?string $number): ?string
    {
        if ($number === null || trim($number) === '') {
            return null;
        }

        $digits = preg_replace('/[^0-9+]/', '', $number);

        return match (true) {
            str_starts_with($digits, '+') => $digits,
            str_starts_with($digits, '00') => '+'.substr($digits, 2),
            str_starts_with($digits, '0') => '+44'.substr($digits, 1),
            default => '+'.$digits,
        };
    }

    /** "+447956493529" is shown as "07956 493529". Other countries keep their code. */
    public static function show(string $number): string
    {
        return preg_replace('/^\+44(\d{4})(\d{6})$/', '0$1 $2', $number);
    }
}
