<?php

namespace App\Support;

/**
 * Phone numbers are stored in one form (+447700900123) so the same number
 * typed as "07700 900123" is recognised as a duplicate.
 */
class Phone
{
    /** UK numbers have ten digits after the 0, and mobiles start with 07. Other countries need + and their code. */
    public static function isValid(string $number, bool $mobile = false): bool
    {
        if (! preg_match('/^\+?[0-9 ()\-]{7,30}$/', trim($number))) {
            return false;
        }

        $normal = self::normalise($number);

        return str_starts_with($normal, '+44')
            ? preg_match($mobile ? '/^\+447\d{9}$/' : '/^\+44[1-9]\d{9}$/', $normal) === 1
            : preg_match('/^(\+|00)/', trim($number)) === 1 && preg_match('/^\+[1-9]\d{7,14}$/', $normal) === 1;
    }

    public static function normalise(?string $number): ?string
    {
        if ($number === null || trim($number) === '') {
            return null;
        }

        // Some people write +44 (0)7700 900123.
        $digits = preg_replace(['/[^0-9+]/', '/^(\+|00)440/'], ['', '+44'], $number);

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
