<?php

namespace Tests\Feature;

use App\Mail\CodeMail;
use App\Models\PushToken;
use App\Models\User;
use App\Services\Notices;
use Firebase\JWT\JWT;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Factory;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

/** Logging in without a password, and notifications on the phone. */
class LoginTest extends TestCase
{
    use RefreshDatabase;

    private const BACK = 'spelthornetennis://login';

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        Http::preventStrayRequests();
    }

    private function google(array $claims): void
    {
        config(['services.google' => ['client_id' => 'google-1', 'client_secret' => 'secret']]);
        Http::fake(['oauth2.googleapis.com/*' => Http::response(['id_token' => 'x.'.JWT::urlsafeB64Encode(json_encode(['aud' => 'google-1', 'email_verified' => true, ...$claims])).'.x'])]);
    }

    /** Goes to Google and back. Returns what the app gets. */
    private function throughGoogle(string $secret): array
    {
        $url = $this->get('/login/google?'.http_build_query(['return_to' => self::BACK, 'challenge' => hash('sha256', $secret)]))->assertRedirectContains('accounts.google.com')->headers->get('Location');
        parse_str(parse_url($url, PHP_URL_QUERY), $query);
        $back = $this->get('/login/google/back?'.http_build_query(['state' => $query['state'], 'code' => 'c']))->assertRedirect()->headers->get('Location');
        $this->assertStringStartsWith(self::BACK, $back);
        parse_str(parse_url($back, PHP_URL_QUERY), $answer);

        return $answer;
    }

    public function test_login_with_a_code_by_email(): void
    {
        $user = User::factory()->create(['email' => 'karen@example.com', 'mobile' => '+447700900123']);
        $known = $this->postJson('/api/auth/login-code', ['login' => 'Karen@example.com'])->assertOk()->json('data.message');
        $this->assertSame($known, $this->postJson('/api/auth/login-code', ['login' => 'nobody@example.com'])->assertOk()->json('data.message'));
        Mail::assertSentCount(1);
        $code = Mail::sent(CodeMail::class)->first()->code;

        $this->postJson('/api/auth/login-with-code', ['login' => 'karen@example.com', 'code' => $code === '123456' ? '654321' : '123456'])->assertJsonValidationErrors('code');
        $token = $this->postJson('/api/auth/login-with-code', ['login' => 'karen@example.com', 'code' => $code])->assertOk()->json('data.token');
        $this->withToken($token)->getJson('/api/profile')->assertOk();
        $this->postJson('/api/auth/login-with-code', ['login' => 'karen@example.com', 'code' => $code])->assertJsonValidationErrors('code');

        // Without a text message service, a code for a mobile goes to the email of that account.
        $this->travel(2)->minutes();
        $this->postJson('/api/auth/login-code', ['login' => '07700 900123'])->assertOk();
        Mail::assertSentCount(2);
        $user->update(['is_active' => false]);
        $this->travel(2)->minutes();
        $this->postJson('/api/auth/login-code', ['login' => '07700 900123'])->assertOk();
        Mail::assertSentCount(2);
        User::factory()->admin()->create(['email' => 'boss@example.com']);
        $this->postJson('/api/auth/login-code', ['login' => 'boss@example.com'])->assertOk();
        Mail::assertSentCount(2);
    }

    public function test_login_with_a_code_by_text_message(): void
    {
        config(['services.sms' => ['driver' => 'twilio', 'sid' => 'AC1', 'token' => 't', 'from' => '+441234567890']]);
        Http::fake(['api.twilio.com/*' => Http::response(['sid' => 'SM1'])]);
        User::factory()->create(['mobile' => '+447700900123']);
        $this->getJson('/api/options')->assertJsonPath('data.login.mobile_code', true);

        $this->postJson('/api/auth/login-code', ['login' => '07700 900123'])->assertOk()->assertJsonPath('data.message', 'If there is an account with this mobile, we have sent it a code by text message.');
        $this->app->terminate();
        $text = Http::recorded()->first()[0];
        $this->assertSame('+447700900123', $text['To']);
        preg_match('/\d{6}/', $text['Body'], $code);
        $this->postJson('/api/auth/login-with-code', ['login' => '07700900123', 'code' => $code[0]])->assertOk();
        Mail::assertNothingSent();
    }

    public function test_login_with_google_makes_an_account_or_finds_it(): void
    {
        $this->get('/login/google?'.http_build_query(['return_to' => self::BACK, 'challenge' => str_repeat('a', 64)]))->assertNotFound();
        $this->google(['sub' => 'g-1', 'email' => 'Anna@example.com', 'given_name' => 'Anna', 'family_name' => 'Lane']);
        $this->get('/login/google?'.http_build_query(['return_to' => 'https://evil.example', 'challenge' => str_repeat('a', 64)]))->assertNotFound();

        $ticket = $this->throughGoogle('my secret')['ticket'];
        $this->postJson('/api/auth/login-with-ticket', ['ticket' => $ticket, 'secret' => 'stolen'])->assertUnprocessable();
        $this->postJson('/api/auth/login-with-ticket', ['ticket' => $ticket, 'secret' => 'my secret'])->assertUnprocessable();

        $login = $this->postJson('/api/auth/login-with-ticket', ['ticket' => $this->throughGoogle('my secret')['ticket'], 'secret' => 'my secret'])->assertOk()->json('data');
        $this->assertSame(['Anna', false], [$login['user']['first_name'], $login['user']['has_password']]);
        $this->assertSame(1, User::where('google_id', 'g-1')->count());

        // The club needs a mobile and an agreement before anything else.
        $this->withToken($login['token'])->getJson('/api/children')->assertForbidden();
        $this->postJson('/api/profile/accept-terms', ['accept_terms' => true])->assertJsonValidationErrors('mobile');
        $this->postJson('/api/profile/accept-terms', ['accept_terms' => true, 'mobile' => '07700 900123'])->assertOk();
        $this->getJson('/api/children')->assertOk();
        $this->putJson('/api/profile/password', ['password' => 'long enough'])->assertOk();
        $this->putJson('/api/profile/password', ['password' => 'another one'])->assertJsonValidationErrors('current_password');
    }

    public function test_google_never_opens_an_account_with_an_unproven_password(): void
    {
        $user = User::factory()->create(['email' => 'anna@example.com', 'email_verified_at' => null]);
        $this->google(['sub' => 'g-1', 'email' => 'anna@example.com']);
        $this->throughGoogle('s');
        $this->assertSame([null, 'g-1'], [$user->refresh()->password, $user->google_id]);

        User::factory()->admin()->create(['email' => 'boss@example.com']);
        Http::swap(new Factory);
        $this->google(['sub' => 'g-2', 'email' => 'boss@example.com']);
        $this->assertArrayHasKey('problem', $this->throughGoogle('s'));
        Http::swap(new Factory);
        $this->google(['sub' => 'g-3', 'email' => 'new@example.com', 'email_verified' => false]);
        $this->assertArrayHasKey('problem', $this->throughGoogle('s'));
    }

    public function test_sign_in_with_apple_checks_the_signature(): void
    {
        $this->postJson('/api/auth/apple', ['identity_token' => 'x'])->assertNotFound();
        config(['services.apple.client_id' => 'com.example.app']);
        $private = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);
        $public = openssl_pkey_get_details($private)['rsa'];
        Http::fake(['appleid.apple.com/auth/keys' => Http::response(['keys' => [['kty' => 'RSA', 'kid' => 'k1', 'alg' => 'RS256', 'use' => 'sig', 'n' => JWT::urlsafeB64Encode($public['n']), 'e' => JWT::urlsafeB64Encode($public['e'])]]])]);
        $claims = ['iss' => 'https://appleid.apple.com', 'aud' => 'com.example.app', 'sub' => 'a-1', 'email' => 'relay@privaterelay.example.com', 'email_verified' => 'true', 'exp' => time() + 600];
        $login = fn (array $changes, $key) => $this->postJson('/api/auth/apple', ['identity_token' => JWT::encode([...$claims, ...$changes], $key, 'RS256', 'k1'), 'first_name' => 'Anna', 'last_name' => 'Lane']);

        $login([], openssl_pkey_new(['private_key_bits' => 2048]))->assertUnprocessable();
        $login(['aud' => 'com.other.app'], $private)->assertUnprocessable();
        $login(['exp' => time() - 600], $private)->assertUnprocessable();
        $login([], $private)->assertOk()->assertJsonPath('data.user.first_name', 'Anna');
        // Apple gives the name and email only the first time.
        $login(['email' => null], $private)->assertOk();
        $this->assertSame(1, User::where('apple_id', 'a-1')->count());
    }

    public function test_notifications_reach_the_phone_until_logout(): void
    {
        $this->withoutDefer();
        $user = User::factory()->create();
        Http::fake(['exp.host/*' => Http::response(['data' => [['status' => 'ok'], ['status' => 'error', 'details' => ['error' => 'DeviceNotRegistered']]]])]);
        $this->postJson('/api/push-tokens', ['token' => 'ExponentPushToken[a]'])->assertUnauthorized();
        $this->loginAs($user);
        $this->postJson('/api/push-tokens', ['token' => 'nonsense'])->assertUnprocessable();
        foreach (['ExponentPushToken[a]', 'ExponentPushToken[a]', 'ExponentPushToken[b]'] as $token) {
            $this->postJson('/api/push-tokens', ['token' => $token])->assertCreated();
        }

        app(Notices::class)->send($user, 'booking', 'Trial booked', 'See you on Monday.', '/bookings');
        Http::assertSent(fn ($request) => $request[0]['to'] === 'ExponentPushToken[a]' && $request[0]['data']['link'] === '/bookings');
        $this->assertSame(['ExponentPushToken[a]'], PushToken::pluck('token')->all());

        $this->postJson('/api/auth/logout', ['push_token' => 'ExponentPushToken[a]'])->assertOk();
        $this->assertSame(0, PushToken::count());
    }
}
