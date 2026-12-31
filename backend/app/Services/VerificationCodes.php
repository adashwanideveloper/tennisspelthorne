<?php

namespace App\Services;

use App\Enums\CodePurpose;
use App\Mail\CodeMail;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;

/** One-time codes sent by email, or by text message to a mobile. Only one code per address and purpose is valid at a time. */
class VerificationCodes
{
    public function __construct(private Sms $sms) {}

    /**
     * Sends a new code, unless one was sent moments ago.
     *
     * @param  string  $email  an email address, or a mobile number with its country code
     * @return int Seconds until another code may be requested.
     */
    public function send(string $email, CodePurpose $purpose, string $firstName): int
    {
        $wait = config('club.codes.resend_seconds');
        $sentAt = $this->query($email, $purpose)->value('sent_at');

        if ($sentAt !== null && ($elapsed = (int) now()->parse($sentAt)->diffInSeconds(now())) < $wait) {
            return $wait - $elapsed;
        }

        $code = (string) random_int(100000, 999999);

        DB::table('verification_codes')->updateOrInsert(['email' => $email, 'purpose' => $purpose->value], [
            'code_hash' => Hash::make($code),
            'attempts' => 0,
            'sent_at' => now(),
            'expires_at' => now()->addMinutes(config('club.codes.expires_minutes')),
        ]);

        str_starts_with($email, '+')
            ? $this->sms->send($email, "{$code} is your code for ".config('club.name').'. It works for '.config('club.codes.expires_minutes').' minutes.')
            : Mail::to($email)->send(new CodeMail($code, $purpose, $firstName));

        return $wait;
    }

    /** Checks a code and uses it up when it is right. */
    public function redeem(string $email, CodePurpose $purpose, string $code): bool
    {
        // The try is counted before the check, so parallel guesses cannot get past the limit.
        $counted = $this->query($email, $purpose)
            ->where('expires_at', '>', now())
            ->where('attempts', '<', config('club.codes.max_attempts'))
            ->increment('attempts');

        $hash = $counted ? $this->query($email, $purpose)->value('code_hash') : null;

        if ($hash === null || ! Hash::check($code, $hash)) {
            return false;
        }

        return $this->query($email, $purpose)->where('code_hash', $hash)->delete() === 1;
    }

    private function query(string $email, CodePurpose $purpose)
    {
        return DB::table('verification_codes')->where('email', $email)->where('purpose', $purpose->value);
    }
}
