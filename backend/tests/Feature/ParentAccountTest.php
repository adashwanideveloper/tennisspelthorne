<?php

namespace Tests\Feature;

use App\Enums\CodePurpose;
use App\Mail\CodeMail;
use App\Models\Player;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class ParentAccountTest extends TestCase
{
    use RefreshDatabase;

    private const FORM = [
        'first_name' => 'Alex', 'last_name' => 'Morgan', 'email' => 'Alex@Example.com ', 'mobile' => '07700 900123',
        'password' => 'court-side', 'accept_terms' => true,
    ];

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
    }

    private function lastCode(string $email, CodePurpose $purpose): string
    {
        return Mail::sent(CodeMail::class, fn (CodeMail $mail) => $mail->hasTo($email) && $mail->purpose === $purpose)->last()->code;
    }

    public function test_parent_registers_verifies_and_gets_a_parent_id(): void
    {
        $this->postJson('/api/auth/register', self::FORM)->assertCreated()->assertJsonPath('data.email', 'alex@example.com');

        $user = User::sole();
        $this->assertSame('+447700900123', $user->mobile);
        $this->assertNotNull($user->terms_accepted_at);
        $this->assertNotSame('court-side', $user->password);

        $this->postJson('/api/auth/login', ['login' => 'alex@example.com', 'password' => 'court-side'])
            ->assertForbidden()->assertJsonPath('code', 'email_not_verified');

        $response = $this->postJson('/api/auth/verify', ['email' => 'alex@example.com', 'code' => $this->lastCode('alex@example.com', CodePurpose::Register)])
            ->assertOk()
            ->assertJsonPath('data.user.code', sprintf('PAR-%06d', $user->guardian->id))
            ->assertJsonPath('data.user.status', 'Account Active');

        $this->withToken($response->json('data.token'))->getJson('/api/profile')->assertOk()->assertJsonPath('data.first_name', 'Alex');
    }

    public function test_registration_needs_valid_details_and_accepted_terms(): void
    {
        $this->postJson('/api/auth/register', [...self::FORM, 'accept_terms' => false])->assertJsonValidationErrors('accept_terms');
        $this->postJson('/api/auth/register', [...self::FORM, 'password' => 'short'])->assertJsonValidationErrors('password');
        $this->postJson('/api/auth/register', [...self::FORM, 'mobile' => 'call me'])->assertJsonValidationErrors('mobile');
        $this->postJson('/api/auth/register', ['email' => ['x']])->assertJsonValidationErrors(['email', 'first_name', 'mobile']);
        $this->assertDatabaseCount('users', 0);
    }

    public function test_email_and_mobile_in_use_are_refused(): void
    {
        User::factory()->create(['email' => 'alex@example.com', 'mobile' => '+447700900123']);

        $this->postJson('/api/auth/register', self::FORM)
            ->assertJsonValidationErrors(['email' => 'already has an account', 'mobile' => 'already has an account']);
    }

    public function test_an_unverified_sign_up_can_be_started_again(): void
    {
        $this->postJson('/api/auth/register', self::FORM)->assertCreated();
        $this->postJson('/api/auth/register', [...self::FORM, 'first_name' => 'Alexandra'])->assertCreated();

        $this->assertSame('Alexandra', User::sole()->first_name);
        Mail::assertSentCount(1);

        $this->postJson('/api/auth/verify', ['email' => 'alex@example.com', 'code' => $this->lastCode('alex@example.com', CodePurpose::Register)])->assertOk();
    }

    public function test_a_parent_added_by_the_club_is_not_cleared_by_a_sign_up(): void
    {
        User::factory()->unverified()->create(['email' => 'alex@example.com', 'password' => null]);

        $this->postJson('/api/auth/register', self::FORM)->assertJsonValidationErrors('email');
        $this->assertDatabaseCount('users', 1);
    }

    public function test_codes_expire_and_stop_after_five_wrong_tries(): void
    {
        $this->postJson('/api/auth/register', self::FORM);
        $code = $this->lastCode('alex@example.com', CodePurpose::Register);
        $wrong = $code === '111111' ? '222222' : '111111';

        foreach (range(1, 5) as $try) {
            $this->postJson('/api/auth/verify', ['email' => 'alex@example.com', 'code' => $wrong])->assertJsonValidationErrors('code');
        }
        $this->postJson('/api/auth/verify', ['email' => 'alex@example.com', 'code' => $code])->assertJsonValidationErrors('code');

        $this->travel(61)->seconds();
        $this->postJson('/api/auth/resend-code', ['email' => 'alex@example.com'])->assertOk();
        $new = $this->lastCode('alex@example.com', CodePurpose::Register);
        $this->travel(11)->minutes();
        $this->postJson('/api/auth/verify', ['email' => 'alex@example.com', 'code' => $new])->assertJsonValidationErrors('code');
    }

    public function test_a_new_code_can_only_be_sent_after_a_minute(): void
    {
        $this->postJson('/api/auth/register', self::FORM);
        $this->travel(20)->seconds();
        $this->postJson('/api/auth/resend-code', ['email' => 'alex@example.com'])->assertOk()->assertJsonPath('data.resend_in', 40);
        Mail::assertSentCount(1);
    }

    public function test_login_refuses_wrong_passwords_and_then_slows_down(): void
    {
        $user = User::factory()->create();

        foreach (range(1, 6) as $try) {
            $this->postJson('/api/auth/login', ['login' => $user->email, 'password' => 'wrong'])->assertJsonValidationErrors('login');
        }
        $this->postJson('/api/auth/login', ['login' => $user->email, 'password' => 'password'])
            ->assertTooManyRequests()->assertJsonPath('code', 'too_many_tries');
    }

    public function test_admin_and_coach_accounts_cannot_use_the_app_login(): void
    {
        foreach (['admin', 'coach'] as $role) {
            $user = User::factory()->{$role}()->create(['password' => 'password']);
            $this->postJson('/api/auth/login', ['login' => $user->email, 'password' => 'password'])->assertUnprocessable();
        }
    }

    public function test_forgotten_password_can_be_reset_and_logs_out_other_devices(): void
    {
        $user = User::factory()->create(['email' => 'alex@example.com']);
        $user->createToken('old phone');

        $this->postJson('/api/auth/forgot-password', ['email' => 'nobody@example.com'])->assertOk();
        Mail::assertNothingSent();

        $this->postJson('/api/auth/forgot-password', ['email' => 'alex@example.com'])->assertOk();
        $this->postJson('/api/auth/reset-password', [
            'email' => 'alex@example.com', 'code' => $this->lastCode('alex@example.com', CodePurpose::ResetPassword), 'password' => 'new-password',
        ])->assertOk();

        $this->assertSame(1, $user->tokens()->count());
        $this->postJson('/api/auth/login', ['login' => 'alex@example.com', 'password' => 'new-password'])->assertOk();
    }

    public function test_profile_changes_are_saved_and_a_new_email_needs_a_code(): void
    {
        $user = User::factory()->create(['email' => 'alex@example.com']);
        $form = ['first_name' => 'Al', 'last_name' => 'Morgan', 'mobile' => '07700 900555', 'email' => 'new@example.com', 'town' => 'Ashford', 'postcode' => 'TW15 0AA'];

        $this->loginAs($user)->putJson('/api/profile', $form)->assertOk()
            ->assertJsonPath('data.email', 'alex@example.com')->assertJsonPath('data.pending_email', 'new@example.com')->assertJsonPath('data.town', 'Ashford');

        $this->postJson('/api/profile/verify-email', ['code' => $this->lastCode('new@example.com', CodePurpose::ChangeEmail)])
            ->assertOk()->assertJsonPath('data.email', 'new@example.com')->assertJsonPath('data.pending_email', null);
    }

    public function test_password_change_needs_the_current_password(): void
    {
        $user = User::factory()->create();
        $this->loginAs($user)->putJson('/api/profile/password', ['current_password' => 'nope', 'password' => 'new-password'])->assertJsonValidationErrors('current_password');
        $this->putJson('/api/profile/password', ['current_password' => 'password', 'password' => 'new-password'])->assertOk();
        $this->getJson('/api/profile')->assertOk();
    }

    public function test_parent_added_by_the_club_must_accept_the_terms_first(): void
    {
        $user = User::factory()->create(['terms_accepted_at' => null]);

        $this->loginAs($user)->getJson('/api/children')->assertForbidden()->assertJsonPath('code', 'terms_required');
        $this->getJson('/api/profile')->assertOk()->assertJsonPath('data.terms_accepted', false);
        $this->postJson('/api/profile/accept-terms', ['accept_terms' => true])->assertOk();
        $this->getJson('/api/children')->assertOk();
    }

    public function test_logout_ends_the_token(): void
    {
        $user = User::factory()->create();
        $this->loginAs($user)->postJson('/api/auth/logout')->assertOk();
        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_switched_off_parent_loses_access_at_once_and_so_do_the_children(): void
    {
        $user = User::factory()->create();
        $player = Player::factory()->create(['guardian_id' => $user->guardian->id]);
        $this->loginAs($user)->putJson("/api/children/{$player->id}/login", ['password' => 'child-pass'])->assertOk();

        $user->update(['is_active' => false]);
        $this->app['auth']->forgetGuards();

        $this->getJson('/api/children')->assertForbidden()->assertJsonPath('code', 'account_inactive');
        $this->postJson('/api/auth/login', ['login' => $user->email, 'password' => 'password'])->assertForbidden();
        $this->postJson('/api/auth/login', ['login' => $player->code, 'password' => 'child-pass'])->assertForbidden();
    }

    public function test_forms_refuse_wrong_details_with_a_helpful_message(): void
    {
        foreach ([
            'first_name' => ['4lex', '...'], 'email' => ['alex@gmail', 'alex.example.com', 'a b@example.com'],
            'mobile' => ['0770090012', '01784 555123', '12345678901', '077009001234', '+44 7700 90012'], 'password' => ['1234567'],
        ] as $field => $values) {
            foreach ($values as $value) {
                $this->postJson('/api/auth/register', [...self::FORM, $field => $value])->assertUnprocessable()->assertOnlyJsonValidationErrors($field);
                // Only the rules are tested here, not the limit on tries.
                Cache::flush();
            }
        }

        // The same number written in other ways, and one from another country.
        foreach (['+44 (0)7700 900123' => '+447700900123', '0044 7700 900124' => '+447700900124', '+353 85 123 4567' => '+353851234567'] as $typed => $stored) {
            $this->postJson('/api/auth/register', [...self::FORM, 'first_name' => "Seán O'Neil", 'email' => 'p'.substr($stored, -4).'@example.com', 'mobile' => $typed])->assertCreated();
            $this->assertDatabaseHas('users', ['mobile' => $stored]);
        }
    }
}
