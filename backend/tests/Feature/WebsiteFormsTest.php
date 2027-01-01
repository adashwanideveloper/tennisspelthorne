<?php

namespace Tests\Feature;

use App\Enums\Stage;
use App\Mail\CodeMail;
use App\Mail\NoticeMail;
use App\Models\ApiKey;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Order;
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

    public function test_the_booking_page_shows_free_sessions_with_a_place(): void
    {
        $session = $this->nextOf('Junior Trial Staines');
        $this->get('/book')->assertOk()->assertSee('This week')->assertSee('Adult Trial')->assertSee('10 places left')->assertDontSee('Junior Improvers');
        $this->get('/book?group=adults')->assertSee('Adult Trial')->assertDontSee('Junior Trial Staines');
        $this->get('/book?group=golf')->assertOk()->assertSee('Junior Trial Staines');

        $this->nextOf('Junior Trial Staines', 1)->forceFill(['seats_taken' => 10])->save();
        $this->nextOf('Junior Trial Staines', 2)->forceFill(['seats_taken' => 10])->save();
        $session->forceFill(['seats_taken' => $session->capacity])->save();
        $this->get('/book')->assertDontSee('Junior Trial Staines');
        $this->get("/book/{$session->id}")->assertOk();
        $this->post("/book/{$session->id}", self::NEW)->assertOk()->assertSee('This session is full.');
        $this->assertSame(0, User::where('email', 'karen.lane@example.com')->count(), 'Nobody gets an account without a booking.');
        $this->get('/book/99999')->assertNotFound();
    }

    public function test_the_timetable_shows_classes_but_does_not_book_them(): void
    {
        $class = $this->nextOf('Junior Improvers');
        $this->get('/classes')->assertOk()->assertSee('Junior Improvers')->assertSee('Members')->assertDontSee('Junior Trial Staines')->assertDontSee("/book/{$class->id}");
        foreach ([0, 1, 2] as $week) {
            $shown = $this->get("/classes?week={$week}")->assertOk()->viewData('sessions');
            $this->assertSame($shown->pluck('programme_id')->unique()->count(), $shown->count(), 'Every weekly class once.');
            $this->assertTrue($shown->every(fn (ClubSession $session) => $session->held_on->between(today()->addDays($week * 7), today()->addDays($week * 7 + 6))));
            $all = ($all ?? collect())->merge($shown->modelKeys());
        }
        $this->assertSame(ClubSession::goingAhead()->upcoming()->where('starts_at', '<', today()->addDays(21))->whereRelation('programme', 'kind', 'class')->count(), $all->count(), 'No class is missing.');
        $this->get('/classes?week=soon')->assertOk()->assertSee('Next 7 days');
        $this->get('/classes?week=9')->assertOk()->assertSee('Next 7 days');
        $this->get("/book/{$class->id}")->assertNotFound();
        $this->post("/book/{$class->id}", self::NEW)->assertNotFound();
        $this->assertSame(0, User::where('email', 'karen.lane@example.com')->count());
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
        Mail::assertSent(NoticeMail::class, fn (NoticeMail $mail) => $mail->hasTo('karen.lane@example.com') && str_contains($mail->render(), 'Choose <strong>Log in with a code</strong>'));

        // The same person again is sent to the app, by email or by mobile.
        $this->post("/book/{$session->id}", [...self::NEW, 'child_first_name' => 'Ben'])->assertSee('You are already registered')->assertSee('This email is already registered.');
        $this->post("/book/{$session->id}", [...self::NEW, 'email' => 'other@example.com'])->assertSee('This mobile is already registered.');
        $this->post('/group-coaching', [...self::ENQUIRY, 'email' => 'karen.lane@example.com'])->assertSessionHasErrors(['registered', 'email']);
        $this->post("/book/{$session->id}", [...self::NEW, 'email' => config('club.demo_admin.email')])->assertSee('belongs to an account of the club');
        $this->assertSame([1, 0], [$user->guardian->players()->count(), SessionRequest::where('email', 'karen.lane@example.com')->count()]);

        // Without a password, a code opens the app.
        $this->postJson('/api/auth/login-code', ['login' => 'karen.lane@example.com'])->assertOk();
        $this->postJson('/api/auth/login-with-code', ['login' => 'karen.lane@example.com', 'code' => $this->codeFor('karen.lane@example.com')])->assertOk()->assertJsonPath('data.user.has_password', false);
    }

    public function test_an_adult_books_alone_and_pays_when_the_free_places_are_gone(): void
    {
        $session = $this->nextOf('Adult Trial');
        $session->programme->update(['free_places' => 0]);
        $me = [...self::NEW, 'for' => 'me', 'child_first_name' => '', 'child_last_name' => ''];
        $this->post("/book/{$session->id}", $me)->assertSee('You need to be 18');
        $page = $this->post("/book/{$session->id}", [...$me, 'date_of_birth' => '1988-02-02'])->assertRedirect()->headers->get('Location');
        $this->get($page)->assertSee('Karen is booked')->assertSee('Pay £10 now');

        $payment = Booking::latest('id')->first()->payments()->sole();
        $demo = $this->get("/payment/{$payment->token}/open")->assertRedirect()->headers->get('Location');
        $this->post($demo, ['result' => 'paid']);
        $this->get($page)->assertSee('£10, paid')->assertDontSee('Pay £10 now');
        $this->get("/payment/{$payment->token}")->assertSee('This page is your receipt')->assertSee('DEMO-')
            // The app opens this page too: nothing on it is for new players.
            ->assertDontSeeText('free session');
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

        $sessions = collect($ask('GET', 'sessions')->assertOk()->json('data'));
        $session = $sessions->firstWhere('name', 'Junior Trial Staines');
        $this->assertSame([['trial'], 'Junior tennis'], [$sessions->pluck('kind')->unique()->all(), $session['group']]);
        $ask('POST', 'booking', ['session_id' => 99999])->assertJsonValidationErrors('session_id');
        $ask('POST', 'booking', [...self::NEW, 'session_id' => $this->nextOf('Junior Improvers')->id])->assertJsonValidationErrors('session');
        $ask('POST', 'booking', [...self::NEW, 'session_id' => $session['id'], 'email' => 'morgan.price@example.com'])->assertJsonValidationErrors(['registered', 'email']);
        $ask('POST', 'booking', [...self::NEW, 'session_id' => $session['id']])->assertCreated()->assertJsonPath('data.player', 'Anna Lane')->assertJsonPath('data.payment_url', null);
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
        $this->get("/embed/booking?key={$key}")->assertSee("/embed/booking/{$session->id}");
        $page = $this->post("/embed/booking/{$session->id}?key={$key}", self::NEW)->assertRedirectContains('/embed/booked/')->headers->get('Location');
        $this->get($page)->assertOk()->assertSee('Anna is booked');
        $this->assertFileExists(public_path('embed.js'));
    }
}
