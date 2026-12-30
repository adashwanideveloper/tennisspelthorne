<?php

namespace App\Rules;

use App\Support\Phone;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** A full UK number, or a number from another country that starts with + and its country code. */
class PhoneNumber implements ValidationRule
{
    public function __construct(private bool $mobile = false) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! Phone::isValid($value, $this->mobile)) {
            $fail($this->mobile ? 'Enter a valid mobile number, for example 07700 900123.' : 'Enter a valid phone number, for example 01784 555123.');
        }
    }
}
