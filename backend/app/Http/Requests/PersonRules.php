<?php

namespace App\Http\Requests;

use App\Models\User;
use App\Support\Phone;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Name, email and mobile rules for parents and coaches. */
class PersonRules
{
    /** Tidies the values first, so "ALEX@Example.com " and "07700 900123" match what is stored. */
    public static function prepare(Request $request): void
    {
        $request->merge(array_filter([
            'email' => is_string($request->input('email')) ? mb_strtolower(trim($request->input('email'))) : null,
            'mobile' => is_string($mobile = $request->input('mobile')) && preg_match(substr(Phone::RULE, 6), $mobile) ? Phone::normalise($mobile) : null,
        ], fn ($value) => $value !== null));
    }

    public static function rules(?User $user = null): array
    {
        return [
            'first_name' => ['required', 'string', 'max:80'],
            'last_name' => ['required', 'string', 'max:80'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user?->id)],
            'mobile' => ['required', 'string', Phone::RULE, Rule::unique('users')->ignore($user?->id)],
        ];
    }

    public static function addressRules(): array
    {
        return [
            'telephone' => ['nullable', 'string', Phone::RULE],
            'address_line_1' => ['nullable', 'string', 'max:120'],
            'address_line_2' => ['nullable', 'string', 'max:120'],
            'town' => ['nullable', 'string', 'max:80'],
            'county' => ['nullable', 'string', 'max:80'],
            'postcode' => ['nullable', 'string', 'max:12'],
        ];
    }

    public static function messages(): array
    {
        return [
            'email.unique' => 'This email address already has an account.',
            'mobile.unique' => 'This mobile number already has an account.',
            'mobile.regex' => 'Enter a valid mobile number.',
            'telephone.regex' => 'Enter a valid phone number.',
        ];
    }
}
