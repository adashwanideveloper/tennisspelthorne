<?php

namespace App\Services;

use App\Enums\Role;
use App\Models\User;
use App\Support\ApiError;
use Firebase\JWT\JWK;
use Firebase\JWT\JWT;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/** Login with Google and Apple. Both are off until the club's own keys are in .env. */
class SocialLogin
{
    private const APPLE = 'https://appleid.apple.com';

    public function hasGoogle(): bool
    {
        return filled(config('services.google.client_id')) && filled(config('services.google.client_secret'));
    }

    public function hasApple(): bool
    {
        return filled(config('services.apple.client_id'));
    }

    /**
     * Google's login page. The app opens it in the browser and gets a one-time ticket back.
     *
     * @param  string  $challenge  SHA-256 of a secret only the app knows, so nobody else can use the ticket
     */
    public function googleUrl(string $returnTo, string $challenge): string
    {
        return 'https://accounts.google.com/o/oauth2/v2/auth?'.http_build_query([
            'client_id' => config('services.google.client_id'), 'redirect_uri' => route('login.google.back'), 'response_type' => 'code',
            'scope' => 'openid email profile', 'prompt' => 'select_account',
            'state' => Crypt::encryptString(json_encode(['to' => $returnTo, 'challenge' => $challenge, 'until' => now()->addMinutes(10)->getTimestamp()])),
        ]);
    }

    /** @return array{to: string, challenge: string}|null */
    public function readState(?string $state): ?array
    {
        $data = $state ? json_decode((string) rescue(fn () => Crypt::decryptString($state), report: false), true) : null;

        return ($data['until'] ?? 0) > now()->getTimestamp() ? $data : null;
    }

    /** What Google sends straight to this server, so its signature needs no second check. */
    public function googleUser(string $code): User
    {
        $token = Http::asForm()->timeout(15)->post('https://oauth2.googleapis.com/token', [
            'code' => $code, 'client_id' => config('services.google.client_id'), 'client_secret' => config('services.google.client_secret'),
            'redirect_uri' => route('login.google.back'), 'grant_type' => 'authorization_code',
        ])->throw()->json('id_token');
        $claims = json_decode(JWT::urlsafeB64Decode(explode('.', (string) $token)[1] ?? ''), true) ?? [];
        abort_unless(($claims['aud'] ?? null) === config('services.google.client_id') && filled($claims['sub'] ?? null), 422);

        return $this->account('google_id', $claims, $claims['given_name'] ?? null, $claims['family_name'] ?? null);
    }

    public function appleUser(string $identityToken, ?string $firstName, ?string $lastName): User
    {
        try {
            $keys = Cache::remember('apple-login-keys', now()->addDay(), fn () => Http::timeout(15)->get(self::APPLE.'/auth/keys')->throw()->json());
            $claims = (array) JWT::decode($identityToken, JWK::parseKeySet($keys));
        } catch (\Exception $e) {
            report($e);
            Cache::forget('apple-login-keys');

            throw new ApiError('apple_failed', 'The login with Apple did not work. Please try again.');
        }

        if (($claims['iss'] ?? null) !== self::APPLE || ($claims['aud'] ?? null) !== config('services.apple.client_id')) {
            throw new ApiError('apple_failed', 'The login with Apple did not work. Please try again.');
        }

        return $this->account('apple_id', $claims, $firstName, $lastName);
    }

    /** A ticket is good for one login within two minutes. */
    public function ticket(User $user, string $challenge): string
    {
        $ticket = Str::random(48);
        Cache::put("login-ticket:{$ticket}", ['user' => $user->id, 'challenge' => $challenge], now()->addMinutes(2));

        return $ticket;
    }

    public function userOf(string $ticket, string $secret): ?User
    {
        $data = Cache::pull("login-ticket:{$ticket}");

        return $data && hash_equals($data['challenge'], hash('sha256', $secret)) ? User::find($data['user']) : null;
    }

    /** The account that has used this login before, the one with the same proven email, or a new parent. */
    private function account(string $column, array $claims, ?string $firstName, ?string $lastName): User
    {
        if ($user = User::where($column, $claims['sub'])->first()) {
            return $user;
        }

        $email = mb_strtolower((string) ($claims['email'] ?? ''));
        if ($email === '' || ! filter_var($claims['email_verified'] ?? false, FILTER_VALIDATE_BOOLEAN)) {
            throw new ApiError('no_email', 'We need a verified email address for your account. Please use another way to log in.');
        }

        return DB::transaction(function () use ($column, $claims, $email, $firstName, $lastName) {
            $user = User::where('email', $email)->first();

            if ($user) {
                if ($user->role === Role::Admin) {
                    throw new ApiError('forbidden', 'This account belongs to the Admin Panel. Please log in there.', 403);
                }
                // Someone else may have signed up with this address without ever proving it, so their password must not stay.
                $user->update([$column => $claims['sub'], ...($user->email_verified_at ? [] : ['email_verified_at' => now(), 'password' => null])]);

                return $user;
            }

            $user = User::create([
                'role' => Role::Parent, 'first_name' => mb_substr($firstName ?: Str::before($email, '@'), 0, 80), 'last_name' => mb_substr($lastName ?: '', 0, 80),
                'email' => $email, 'email_verified_at' => now(), $column => $claims['sub'],
            ]);
            $user->guardian()->create();

            return $user;
        });
    }
}
