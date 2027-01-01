<?php

namespace App\Services;

use App\Enums\CodePurpose;
use App\Enums\Role;
use App\Models\User;
use App\Support\Phone;

/** Logging in to the app with a code instead of a password. */
class MemberCodes
{
    public function __construct(private VerificationCodes $codes, private Sms $sms) {}

    /**
     * Sends a code to the account with this email or mobile. The answer is the same when there is none,
     * so this cannot be used to find out who has an account.
     *
     * @param  list<Role>  $roles
     * @return array{resend_in: int, message: string}
     */
    public function send(string $login, CodePurpose $purpose, array $roles): array
    {
        [$user, $address] = $this->find($login, $roles);
        $wait = $user?->canUseAccount() ? $this->codes->send($address, $purpose, $user->first_name) : config('club.codes.resend_seconds');
        $byText = ! str_contains($login, '@') && $this->sms->enabled();

        return ['resend_in' => $wait, 'message' => $byText ? 'If there is an account with this mobile, we have sent it a code by text message.' : 'If there is an account, we have sent a code to its email address.'];
    }

    /** @param list<Role> $roles */
    public function redeem(string $login, string $code, CodePurpose $purpose, array $roles): ?User
    {
        [$user, $address] = $this->find($login, $roles);

        if (! $user?->canUseAccount() || ! $this->codes->redeem($address, $purpose, $code)) {
            return null;
        }

        // A code that arrived by email also proves the address.
        if ($address === $user->email && $user->email_verified_at === null) {
            $user->update(['email_verified_at' => now()]);
        }

        return $user;
    }

    /** @return array{0: ?User, 1: ?string} the account, and where its code goes */
    private function find(string $login, array $roles): array
    {
        $login = trim($login);
        $byEmail = str_contains($login, '@');
        $value = $byEmail ? mb_strtolower($login) : Phone::normalise($login);
        $user = User::whereIn('role', $roles)->where($byEmail ? 'email' : 'mobile', $value)->first();

        return [$user, ! $byEmail && $this->sms->enabled() ? $user?->mobile : $user?->email];
    }
}
