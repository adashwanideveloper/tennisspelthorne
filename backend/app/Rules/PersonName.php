<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** A name in any language: letters, with spaces, dots, dashes and apostrophes between them. The app uses the same rule. */
class PersonName implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! preg_match("/^\pL[\pL\pM '’.\-]*$/u", $value)) {
            $fail('Use letters only, for example Anna-Marie.');
        }
    }
}
