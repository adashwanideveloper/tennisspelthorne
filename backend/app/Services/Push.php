<?php

namespace App\Services;

use App\Models\PushToken;
use Illuminate\Support\Facades\Http;

/** Notifications on the phone, through Expo, which passes them on to Apple and Google. */
class Push
{
    private const URL = 'https://exp.host/--/api/v2/push/send';

    /** @param list<int> $userIds */
    public function send(array $userIds, string $title, string $body, ?string $link = null): void
    {
        if (! config('services.expo.push')) {
            return;
        }

        // Expo takes 100 messages at a time.
        PushToken::whereIn('user_id', $userIds)->pluck('token')->chunk(100)->each(function ($tokens) use ($title, $body, $link) {
            $tokens = $tokens->values();
            $answer = Http::timeout(15)->acceptJson()
                ->when(config('services.expo.token'), fn ($http, $token) => $http->withToken($token))
                ->post(self::URL, $tokens->map(fn (string $token) => ['to' => $token, 'title' => $title, 'body' => $body, 'sound' => 'default', 'data' => ['link' => $link]])->all())
                ->throw()->json('data', []);

            // The app was deleted from these phones.
            $gone = collect($answer)->filter(fn (array $ticket) => ($ticket['details']['error'] ?? null) === 'DeviceNotRegistered')->keys()->map(fn (int $index) => $tokens[$index]);
            PushToken::whereIn('token', $gone)->delete();
        });
    }
}
