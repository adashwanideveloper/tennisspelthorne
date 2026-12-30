<?php

namespace App\Http\Controllers\Api;

use App\Enums\CodePurpose;
use App\Http\Requests\PersonRules;
use App\Http\Resources\ProfileResource;
use App\Models\Page;
use App\Models\User;
use App\Services\VerificationCodes;
use App\Support\Phone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class ProfileController
{
    public function show(Request $request): ProfileResource
    {
        return new ProfileResource($request->user());
    }

    /** A new email address only takes effect once the code sent to it is entered. */
    public function update(Request $request, VerificationCodes $codes): ProfileResource
    {
        $user = $request->user();
        PersonRules::prepare($request);
        $data = $request->validate([...PersonRules::rules($user), ...PersonRules::addressRules()], PersonRules::messages());

        $address = Arr::only($data, array_keys(PersonRules::addressRules()));
        if (array_key_exists('telephone', $address)) {
            $address['telephone'] = Phone::normalise($address['telephone']);
        }

        $newEmail = $data['email'] === $user->email ? null : $data['email'];

        DB::transaction(function () use ($user, $data, $address, $newEmail) {
            $user->update([...Arr::only($data, ['first_name', 'last_name', 'mobile']), 'pending_email' => $newEmail]);
            $user->guardian->update($address);
        });

        if ($newEmail) {
            $codes->send($newEmail, CodePurpose::ChangeEmail, $user->first_name);
        }

        return new ProfileResource($user);
    }

    public function verifyEmail(Request $request, VerificationCodes $codes): ProfileResource
    {
        $user = $request->user();
        $data = $request->validate(['code' => ['required', 'digits:6']]);

        if (! $user->pending_email || ! $codes->redeem($user->pending_email, CodePurpose::ChangeEmail, $data['code'])) {
            throw ValidationException::withMessages(['code' => 'That code is not right or has expired. Save your new email again to get another code.']);
        }

        if (User::where('email', $user->pending_email)->exists()) {
            $user->update(['pending_email' => null]);

            throw ValidationException::withMessages(['code' => 'This email address already has an account.']);
        }

        $user->update(['email' => $user->pending_email, 'pending_email' => null, 'email_verified_at' => now()]);

        return new ProfileResource($user);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', Password::min(8), 'max:200'],
        ]);

        if (! Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages(['current_password' => 'Your current password is not right.']);
        }

        $user->update(['password' => $data['password']]);
        $user->tokens()->whereKeyNot($user->currentAccessToken()->getKey())->delete();

        return response()->json(['message' => 'Password changed.']);
    }

    public function acceptTerms(Request $request): ProfileResource
    {
        $request->validate(['accept_terms' => ['accepted']]);
        $request->user()->update(['terms_accepted_at' => now(), 'terms_version' => Page::termsVersion()]);

        return new ProfileResource($request->user());
    }
}
