<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** Laravel's own rule accepts an address without a dot in the domain, such as "anna@gmail". */
class EmailAddress implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! filter_var($value, FILTER_VALIDATE_EMAIL) || ! preg_match('/\.[^.@\s]{2,}$/', $value)) {
            $fail('Enter a valid email address, for example name@example.com.');
        }
    }
}
