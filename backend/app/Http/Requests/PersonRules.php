<?php

namespace App\Http\Requests;

use App\Models\User;
use App\Rules\EmailAddress;
use App\Rules\PersonName;
use App\Rules\PhoneNumber;
use App\Rules\Postcode;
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
            'mobile' => is_string($mobile = $request->input('mobile')) && Phone::isValid($mobile, mobile: true) ? Phone::normalise($mobile) : null,
            'postcode' => is_string($request->input('postcode')) ? mb_strtoupper(trim($request->input('postcode'))) : null,
        ], fn ($value) => $value !== null));
    }

    public static function rules(?User $user = null): array
    {
        return [
            'first_name' => ['required', 'string', 'max:80', new PersonName],
            'last_name' => ['required', 'string', 'max:80', new PersonName],
            'email' => ['required', 'string', 'max:255', new EmailAddress, Rule::unique('users')->ignore($user?->id)],
            'mobile' => ['required', 'string', new PhoneNumber(mobile: true), Rule::unique('users')->ignore($user?->id)],
        ];
    }

    public static function addressRules(): array
    {
        return [
            'telephone' => ['nullable', 'string', new PhoneNumber],
            'address_line_1' => ['nullable', 'string', 'max:120'],
            'address_line_2' => ['nullable', 'string', 'max:120'],
            'town' => ['nullable', 'string', 'max:80'],
            'county' => ['nullable', 'string', 'max:80'],
            'postcode' => ['nullable', 'string', 'max:12', new Postcode],
        ];
    }

    public static function messages(): array
    {
        return [
            'email.unique' => 'This email address already has an account.',
            'mobile.unique' => 'This mobile number already has an account.',
        ];
    }
}
