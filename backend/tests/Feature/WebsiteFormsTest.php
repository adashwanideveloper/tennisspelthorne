<?php

namespace Tests\Feature;

use App\Enums\Stage;
use App\Mail\CodeMail;
use App\Models\ApiKey;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Order;
use App\Models\Player;
use App\Models\SessionRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

/** The three forms on our website, inside other websites and through the API. */
class WebsiteFormsTest extends TestCase
{
    use RefreshDatabase;

    private const NEW = [
        'step' => 'new', 'for' => 'child', 'first_name' => 'Karen', 'last_name' => 'Lane', 'email' => 'Karen.Lane@example.com', 'phone' => '07700 900711', 'child_first_name' => 'Anna', 'child_last_name' => 'Lane',
        'date_of_birth' => '2018-04-02', 'gender' => 'female', 'emergency_name' => 'Pat Lane', 'emergency_phone' => '07700 900712', 'experience' => '', 'terms' => '1',
    ];

    private const ENQUIRY = ['programme' => 'Pickleball', 'first_name' => 'Erin', 'last_name' => 'Lane', 'email' => 'erin@example.com', 'phone' => '07700 900333', 'experience' => 'None', 'days' => ['Mondays']];

    private const MEMBER = [
        'first_name' => 'Eva', 'last_name' => 'Barnes', 'gender' => 'female', 'date_of_birth' => '1990-04-02', 'email' => 'eva@example.com', 'phone' => '07700 900111',
        'emergency_name' => 'Pat Barnes', 'emergency_phone' => '07700 900222', 'medical' => 'None', 'terms' => '1',
    ];

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutDefer();
        config(['services.stripe.demo' => true]);
        $this->travelTo(Carbon::parse('2027-01-11 09:00', 'Europe/London'));
        $this->seed();
        Mail::fake();
        $this->admin = User::where('email', config('club.demo_admin.email'))->sole();
    }

    private function nextOf(string $programme, int $skip = 0): ClubSession
    {
        return ClubSession::whereHas('programme', fn ($query) => $query->where('name', $programme))->upcoming()->orderBy('starts_at')->skip($skip)->firstOrFail();
    }

    private function key(?string $websites = null): string
    {
        $key = new ApiKey(['name' => 'Main website', 'websites' => $websites]);

        return $key->renew();
    }

    private function codeFor(string $email): string
    {
        return Mail::sent(CodeMail::class, fn ($mail) => $mail->hasTo($email))->last()->code;
    }

    public function test_the_booking_page_shows_only_free_places(): void
    {
        $session = $this->nextOf('Junior Trial Staines');
        $this->get('/book')->assertOk()->assertSee('Adult Trial')->assertDontSee('Junior Improvers');
        $this->get('/book?day=2027-01-13')->assertSee('Junior Trial Staines')->assertSee('10 places left');
        $this->get('/book?kind=class&day=2027-01-13')->assertSee('Junior Improvers')->assertSee('Members');

        $session->forceFill(['seats_taken' => $session->capacity])->save();
        $this->get('/book?day=2027-01-13')->assertDontSee('Junior Trial Staines');
        $this->get("/book/{$session->id}")->assertOk();
        $this->post("/book/{$session->id}", self::NEW)->assertOk()->assertSee('This session is full.');
        $this->assertSame(0, User::where('email', 'karen.lane@example.com')->count(), 'Nobody gets an account without a booking.');
        $this->get('/book/99999')->assertNotFound();
    }

    public function test_a_new_family_books_a_trial_and_gets_an_account(): void
    {
        $session = $this->nextOf('Junior Trial Staines');
        $this->post("/book/{$session->id}", ['step' => 'new', 'for' => 'child'])->assertOk()->assertSee('Please check the marked fields below.');
        $this->post("/book/{$session->id}", [...self::NEW, 'date_of_birth' => '2024-01-01'])->assertSee('This session is for Ages 7 to 13.');

        $page = $this->post("/book/{$session->id}", self::NEW)->assertRedirect()->headers->get('Location');
        $this->get($page)->assertOk()->assertSee('Anna is booked')->assertSee('TRL-');
        $this->get(strtok($page, '?'))->assertForbidden();

        $booking = Booking::whereHas('player', fn ($player) => $player->where('first_name', 'Anna'))->sole();
        $user = $booking->player->guardian->user;
        $this->assertSame([Stage::Provisional, 'karen.lane@example.com', '+447700900711', null, 'Website'], [$booking->player->stage, $user->email, $user->mobile, $user->password, $booking->source]);
        $this->assertNotNull($user->terms_accepted_at);

        // The same person again is asked to use the account.
        $this->post("/book/{$session->id}", [...self::NEW, 'child_first_name' => 'Ben'])->assertSee('There is an account with this already.');
        $this->post("/book/{$session->id}", [...self::NEW, 'email' => config('club.demo_admin.email')])->assertSee('belongs to an account of the club');

        // Without a password, a code opens the app.
        $this->postJson('/api/auth/login-code', ['login' => 'karen.lane@example.com'])->assertOk();
        $this->postJson('/api/auth/login-with-code', ['login' => 'karen.lane@example.com', 'code' => $this->codeFor('karen.lane@example.com')])->assertOk()->assertJsonPath('data.user.has_password', false);
    }

    public function test_an_adult_books_a_paid_class_alone(): void
    {
        $session = $this->nextOf('Pickleball Social');
        $me = [...self::NEW, 'for' => 'me', 'child_first_name' => '', 'child_last_name' => ''];
        $this->post("/book/{$session->id}", $me)->assertSee('You need to be 18');
        $page = $this->post("/book/{$session->id}", [...$me, 'date_of_birth' => '1988-02-02'])->assertRedirect()->headers->get('Location');
        $this->get($page)->assertSee('Karen is booked')->assertSee('Pay £8 now');

        $payment = Booking::latest('id')->first()->payments()->sole();
        $demo = $this->get("/payment/{$payment->token}/open")->assertRedirect()->headers->get('Location');
        $this->post($demo, ['result' => 'paid']);
        $this->get($page)->assertSee('£8, paid')->assertDontSee('Pay £8 now');
        $this->get("/payment/{$payment->token}")->assertSee('This page is your receipt')->assertSee('DEMO-');
    }

    public function test_a_member_books_with_a_code(): void
    {
        $session = $this->nextOf('Junior Improvers');
        $url = "/book/{$session->id}";
        $this->get($url)->assertSee('This class is for members.')->assertDontSee('I am new here');
        $this->post($url, ['step' => 'code', 'login' => 'nobody@example.com'])->assertSee('If there is an account, we have sent a code');
        Mail::assertNotSent(CodeMail::class);

        $this->post($url, ['step' => 'code', 'login' => '07700 900107']);
        $this->post($url, ['step' => 'verify', 'login' => '07700 900107', 'code' => '000000'])->assertSee('That code is not right');
        $page = $this->post($url, ['step' => 'verify', 'login' => '07700 900107', 'code' => $this->codeFor('morgan.price@example.com')])->assertOk()->assertSee('Who will play?')->assertSee('Ella')->assertSee('Included in the membership');
        preg_match('/name="pass" value="([^"]+)"/', $page->getContent(), $pass);
        $ella = Player::where('first_name', 'Ella')->sole();
        $leo = Player::where('first_name', 'Leo')->sole();

        $this->post($url, ['step' => 'book', 'pass' => 'wrong', 'player_id' => $ella->id])->assertSee('please ask for a new code');
        $this->post($url, ['step' => 'book', 'pass' => $pass[1], 'player_id' => $leo->id])->assertSee('Please choose who will play.');
        $this->post($url, ['step' => 'book', 'pass' => $pass[1], 'player_id' => $ella->id])->assertRedirect();
        $this->assertTrue($ella->bookings()->live()->where('club_session_id', $session->id)->exists());

        $this->travel(31)->minutes();
        $this->post($url, ['step' => 'book', 'pass' => $pass[1], 'player_id' => $ella->id])->assertSee('please ask for a new code');
    }

    public function test_the_membership_form_creates_or_links_the_account_after_the_payment(): void
    {
        // An address the club knows already, and a day to start.
        $form = [...self::MEMBER, 'first_name' => 'Billie', 'last_name' => 'Ford', 'email' => 'billie.ford@example.com', 'starts_on' => '2027-02-01'];
        $this->post('/membership/adult-plan', [...$form, 'starts_on' => '2027-01-01'])->assertSessionHasErrors('starts_on');
        $page = $this->post('/membership/adult-plan', $form)->assertRedirectContains('/demo')->headers->get('Location');
        $order = Order::latest('id')->first();
        $this->get("/order/{$order->token}")->assertSee('One step left: the payment');
        $this->assertNull($order->player_id);

        $this->get($this->post($page, ['result' => 'paid'])->headers->get('Location'))->assertOk()->assertSee('Your payment has arrived')->assertSee('MEM-');
        $user = User::where('email', 'billie.ford@example.com')->sole();
        $player = $user->guardian->players()->sole();
        $this->assertSame(['2027-02-01', '2027-02-28', 'upcoming'], [$player->membership->starts_on->toDateString(), $player->membership->ends_on->toDateString(), $player->membership->state()->value]);

        $this->post('/membership/adult-plan', [...self::MEMBER, 'email' => 'rachel.stone@example.com'])->assertSessionHasErrors('email');
    }

    public function test_the_admin_makes_changes_and_revokes_keys(): void
    {
        $this->loginAs($this->admin);
        $this->postJson('/api/admin/api-keys', ['name' => 'Main website', 'websites' => 'not a website!'])->assertJsonValidationErrors('websites');
        $made = $this->postJson('/api/admin/api-keys', ['name' => 'Main website', 'websites' => "www.example.com\nhttps://Shop.example.com/page"])->assertCreated()->assertJsonPath('data.websites', "https://www.example.com\nhttps://shop.example.com")->json('data');
        $list = $this->getJson('/api/admin/api-keys')->assertJsonCount(3, 'data.links')->json('data.keys');
        $this->assertSame(['key' => false, 'key_hash' => false], ['key' => isset($list[0]['key']), 'key_hash' => isset($list[0]['key_hash'])]);
        $this->assertSame(substr($made['key'], -4), $list[0]['ends_with']);

        $try = fn (string $key) => $this->getJson('/api/forms/options', ['X-Api-Key' => $key]);
        $try($made['key'])->assertOk()->assertJsonCount(5, 'data.plans');
        $new = $this->postJson("/api/admin/api-keys/{$made['id']}/renew")->assertOk()->json('data.key');
        $try($made['key'])->assertUnauthorized()->assertJsonPath('code', 'invalid_key');
        $try($new)->assertOk();
        $this->postJson("/api/admin/api-keys/{$made['id']}/revoke")->assertOk();
        $try($new)->assertUnauthorized();
        $this->get("/embed/enquiry?key={$new}")->assertUnauthorized()->assertSee('needs a valid key');
    }

    public function test_the_forms_through_the_api(): void
    {
        $key = $this->key('https://www.example.com');
        $ask = fn (string $method, string $path, array $data = [], string $origin = 'https://www.example.com') => $this->json($method, "/api/forms/{$path}", $data, ['X-Api-Key' => $key, 'Origin' => $origin]);

        $this->postJson('/api/forms/enquiry', self::ENQUIRY)->assertUnauthorized();
        $ask('POST', 'enquiry', self::ENQUIRY, 'https://evil.example')->assertForbidden();
        $ask('POST', 'enquiry', [])->assertJsonValidationErrors(['email', 'days']);
        $ask('POST', 'enquiry', self::ENQUIRY)->assertCreated();
        $this->assertSame('Main website', SessionRequest::latest('id')->first()->source);
        $this->assertSame(2, ApiKey::sole()->uses);

        $plan = $ask('GET', 'options')->json('data.plans.0.id');
        $ask('POST', 'membership', self::MEMBER)->assertJsonValidationErrors('plan_id');
        $order = $ask('POST', 'membership', [...self::MEMBER, 'plan_id' => $plan])->assertCreated()->assertJsonPath('data.status', 'pending')->json('data');
        $this->get($order['payment_url'])->assertRedirectContains('/demo');

        $session = collect($ask('GET', 'sessions?kind=trial')->assertOk()->json('data'))->firstWhere('name', 'Junior Trial Staines');
        $ask('POST', 'booking', [...self::NEW, 'session_id' => $session['id']])->assertCreated()->assertJsonPath('data.player', 'Anna Lane')->assertJsonPath('data.payment_url', null);

        $class = $this->nextOf('Junior Improvers')->id;
        $login = 'morgan.price@example.com';
        $ask('POST', 'booking/code', ['login' => $login])->assertOk();
        $verified = $ask('POST', 'booking/verify', ['login' => $login, 'code' => $this->codeFor($login), 'session_id' => $class])->assertOk()->json('data');
        $ella = collect($verified['players'])->firstWhere('name', 'Ella Price');
        $this->assertSame([null, 0], [$ella['problem'], $ella['price_pence']]);
        $ask('POST', 'booking', ['session_id' => $class, 'member_pass' => $verified['member_pass'], 'player_id' => $ella['id']])->assertCreated();
        $ask('POST', 'booking', ['session_id' => $class, 'member_pass' => 'x', 'player_id' => $ella['id']])->assertJsonValidationErrors('member_pass');
        $this->assertSame('Main website', Booking::latest('id')->first()->source);
    }

    public function test_the_forms_inside_another_website(): void
    {
        $key = $this->key('https://www.example.com');
        $this->get('/embed/enquiry')->assertUnauthorized();
        $this->get("/embed/enquiry?key={$key}")->assertOk()->assertHeader('Content-Security-Policy', "frame-ancestors 'self' https://www.example.com")->assertSee(e("key={$key}"), false)->assertDontSee('Main menu');
        $this->post("/embed/enquiry?key={$key}", [])->assertOk()->assertSee('Please check the marked fields below.');
        $sent = $this->post("/embed/enquiry?key={$key}", self::ENQUIRY)->assertRedirect()->headers->get('Location');
        $this->get($sent)->assertSee('we have your request');

        $this->get("/embed/membership?key={$key}")->assertSee('/embed/membership/adult-plan');
        $order = $this->post("/embed/membership/adult-plan?key={$key}", self::MEMBER)->assertRedirect()->headers->get('Location');
        $this->get($order)->assertSee('Go to the payment')->assertSee('target="_top"', false);

        $session = $this->nextOf('Junior Trial Staines');
        $this->get("/embed/booking?key={$key}&day=2027-01-13")->assertSee("/embed/booking/{$session->id}");
        $page = $this->post("/embed/booking/{$session->id}?key={$key}", self::NEW)->assertRedirectContains('/embed/booked/')->headers->get('Location');
        $this->get($page)->assertOk()->assertSee('Anna is booked');
        $this->assertFileExists(public_path('embed.js'));
    }
}
