<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/** Text messages, for codes only. Off until the club has an account with Twilio. */
class Sms
{
    public function enabled(): bool
    {
        return match (config('services.sms.driver')) {
            'twilio' => filled(config('services.sms.sid')) && filled(config('services.sms.token')) && filled(config('services.sms.from')),
            'log' => ! app()->isProduction(),
            default => false,
        };
    }

    public function send(string $mobile, string $text): void
    {
        if (config('services.sms.driver') === 'log') {
            Log::info("Text message to {$mobile}: {$text}");

            return;
        }

        $sid = config('services.sms.sid');
        Http::asForm()->withBasicAuth($sid, config('services.sms.token'))->timeout(15)
            ->post("https://api.twilio.com/2010-04-01/Accounts/{$sid}/Messages.json", ['To' => $mobile, 'From' => config('services.sms.from'), 'Body' => $text])
            ->throw();
    }
}
