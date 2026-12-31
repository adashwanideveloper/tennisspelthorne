<?php

namespace Tests\Feature;

use App\Enums\MembershipState;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\Stage;
use App\Mail\NoticeMail;
use App\Models\Membership;
use App\Models\MembershipPlan;
use App\Models\Payment;
use App\Models\Player;
use App\Models\Programme;
use App\Models\User;
use App\Services\Bookings;
use App\Services\Memberships;
use App\Services\Payments;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Tests\FakesStripe;
use Tests\TestCase;

/** From choosing a plan to the last day of the membership. */
class MembershipTest extends TestCase
{
    use FakesStripe, RefreshDatabase;

    private User $admin;

    private User $parent;

    private Player $harry;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->withoutDefer();
        config(['services.stripe.demo' => true]);
        $this->at('2027-01-11');
        $this->seed();
        $this->at('2027-01-11');
        $this->admin = User::where('email', config('club.demo_admin.email'))->sole();
        // Approved after a trial, so a plan can be chosen.
        $this->harry = $this->player('Harry');
        $this->parent = $this->harry->guardian->user;
    }

    private function at(string $day): void
    {
        $this->travelTo(Carbon::parse("{$day} 09:00", 'Europe/London'));
    }

    private function player(string $name): Player
    {
        return Player::with('guardian.user', 'membership.plan')->where('first_name', $name)->firstOrFail();
    }

    private function plan(string $name): MembershipPlan
    {
        return MembershipPlan::where('name', $name)->sole();
    }

    private function shop(?Player $player = null): string
    {
        return "/api/children/{$this->id($player)}/membership";
    }

    private function id(?Player $player): int
    {
        return ($player ?? $this->harry)->id;
    }

    /** Harry pays the Performance plan at the club today. */
    private function join(string $plan = 'Junior Performance Plan'): Membership
    {
        app(Payments::class)->settle(app(Payments::class)->forPlan($this->harry, $this->plan($plan)), PaymentMethod::Cash);

        return $this->harry->membership()->sole();
    }

    public function test_an_approved_child_becomes_a_permanent_member_only_after_the_payment(): void
    {
        $this->loginAs($this->parent);
        $page = $this->getJson($this->shop())->assertOk()->assertJsonPath('data.problem', null)->assertJsonPath('data.offer.level', 'Improver')->assertJsonPath('data.membership', null)->json('data');
        $class = collect($page['classes'])->firstWhere('name', 'Junior Improvers');
        $this->assertSame($class, $page['classes'][0], 'The class of the recommended level comes first.');

        $answer = $this->postJson($this->shop(), ['plan_id' => $this->plan('Junior Performance Plan')->id, 'programme_id' => $class['id'], 'return_to' => 'spelthornetennis://membership'])->assertCreated()
            ->assertJsonPath('data.payment.status', 'pending')->json('data');
        $this->assertSame([Stage::Offered, 0], [$this->harry->fresh()->stage, $this->harry->membership()->count()]);

        // The demo page: first a card that is refused, then one that works.
        $this->get($answer['url'])->assertOk()->assertSee('No money moves')->assertSee('Junior Performance Plan for Harry Evans');
        $this->post($answer['url'], ['result' => 'failed'])->assertRedirectContains('/payment/');
        $this->getJson("/api/payments/{$answer['payment']['id']}")->assertJsonPath('data.status', 'failed');
        $this->assertSame(0, $this->harry->membership()->count());

        $back = $this->post($answer['url'], ['result' => 'paid'])->headers->get('Location');
        $this->post($answer['url'], ['result' => 'paid']);
        $this->get($back)->assertOk()->assertSee('Thank you')->assertSee('spelthornetennis://membership');

        $this->getJson("/api/children/{$this->harry->id}")->assertJsonPath('data.status', 'Active Member');
        $membership = $this->getJson($this->shop())->assertJsonPath('data.membership.status', 'Active')->assertJsonPath('data.membership.ends_on', '2027-02-10')->assertJsonPath('data.membership.level_name', 'Improver')
            ->assertJsonPath('data.membership.classes.0.name', 'Junior Improvers')->assertJsonPath('data.membership.classes.0.coach', 'Marcus Bell')->json('data.membership');
        $this->assertMatchesRegularExpression('/^MEM-\d{6}$/', $membership['code']);
        $this->assertGreaterThan(2, $this->harry->bookings()->live()->where('is_weekly', true)->count());

        // One confirmation with the receipt, although the button was pressed twice.
        Mail::assertSent(NoticeMail::class, fn (NoticeMail $mail) => $mail->hasTo($this->parent->email) && ($mail->facts['Membership ID'] ?? null) === $membership['code'] && str_starts_with($mail->facts['Transaction ID'] ?? '', 'DEMO-'));
        $this->assertSame(1, $this->parent->notices()->where('kind', 'membership')->count());
        $this->getJson('/api/payments')->assertJsonCount(1, 'data')->assertJsonPath('data.0.status', 'paid')->assertJsonPath('data.0.period_to', '2027-02-10');
    }

    public function test_who_may_not_buy(): void
    {
        $plan = ['plan_id' => $this->plan('Adult Plan')->id];
        $leo = $this->player('Leo');
        $this->loginAs($leo->guardian->user);

        $this->postJson($this->shop($leo), $plan)->assertConflict()->assertJsonPath('message', 'Please book a free trial for Leo first. After it, you can choose a plan.');
        $this->postJson($this->shop(), $plan)->assertNotFound();
        $this->getJson($this->shop())->assertNotFound();
        $this->postJson("{$this->shop()}/cancel")->assertNotFound();
        $this->getJson('/api/payments/'.Payment::where('guardian_id', '!=', $leo->guardian_id)->value('id'))->assertNotFound();

        $this->loginAs($this->parent);
        $this->postJson($this->shop(), ['plan_id' => 999])->assertJsonValidationErrors('plan_id');
        $this->postJson($this->shop(), [...$plan, 'starts_on' => '2027-06-01'])->assertJsonValidationErrors('starts_on');
        $adults = Programme::where('name', 'Adult Tennis')->value('id');
        $this->postJson($this->shop(), [...$plan, 'programme_id' => $adults])->assertJsonValidationErrors('programme_id');

        // A child with an own login sees the membership, but parents do the buying.
        $this->loginAs($this->player('Mia')->user);
        $this->getJson('/api/payments')->assertForbidden();
    }

    public function test_the_list_and_the_membership_always_agree_on_the_state(): void
    {
        $membership = $this->join();
        $seen = [];

        foreach ([['2027-01-20', []], ['2027-02-04', []], ['2027-02-13', []], ['2027-02-20', []], ['2027-01-20', ['starts_on' => '2027-01-25']], ['2027-02-12', ['auto_renews' => true]], ['2027-02-13', ['auto_renews' => true]],
            ['2027-02-05', ['cancelled_at' => now(), 'last_day' => '2027-02-10']], ['2027-02-11', ['cancelled_at' => now(), 'last_day' => '2027-02-10']]] as [$day, $changes]) {
            $this->at($day);
            $membership->fill(['starts_on' => '2027-01-11', 'auto_renews' => false, 'cancelled_at' => null, 'last_day' => null, ...$changes])->save();
            $state = $membership->refresh()->state();
            $seen[] = $state->value;
            foreach (MembershipState::cases() as $case) {
                $this->assertSame($case === $state, Membership::whereKey($membership->id)->inState($case)->exists(), "{$day}: {$case->value} in the list, {$state->value} on the membership.");
            }
        }

        $this->assertSame(['active', 'due', 'overdue', 'expired', 'upcoming', 'active', 'overdue', 'active', 'cancelled'], $seen);
    }

    public function test_reminders_come_once_and_the_places_are_free_after_the_grace_days(): void
    {
        $membership = $this->join();
        $class = Programme::where('name', 'Junior Improvers')->sole();
        app(Bookings::class)->enrol($class, $this->harry->fresh(), notify: false);
        $memberships = app(Memberships::class);
        $titles = fn () => $this->parent->notices()->where('kind', 'membership')->orderBy('id')->pluck('title')->all();

        $this->at('2027-02-02');
        $memberships->daily();
        $this->assertCount(1, $titles());
        foreach (['2027-02-03', '2027-02-04', '2027-02-11', '2027-02-12'] as $day) {
            $this->at($day);
            $memberships->daily();
        }
        $this->assertSame(['Harry is now a member', "Harry's membership ends soon", "The payment for Harry's membership is missing"], $titles());

        // The link in the email leads to the payment, without a login.
        $payment = Payment::where('player_id', $this->harry->id)->where('status', 'pending')->sole();
        Mail::assertSent(NoticeMail::class, fn (NoticeMail $mail) => ($mail->button[1] ?? null) === route('site.payment', $payment->token));
        $this->get("/payment/{$payment->token}")->assertOk()->assertSee('Pay by card')->assertSee('Harry Evans');

        $this->at('2027-02-18');
        $memberships->daily();
        $memberships->daily();
        $this->assertCount(4, $titles());
        $this->assertSame(Stage::Lapsed, $this->harry->fresh()->stage);
        $this->assertSame([0, 0], [$this->harry->programmes()->count(), $this->harry->bookings()->live()->whereNull('attendance')->whereHas('session', fn ($session) => $session->upcoming())->count()]);
        $this->assertSame(PaymentStatus::Cancelled, $payment->fresh()->status);

        // Coming back keeps the same Membership ID.
        $this->loginAs($this->parent)->getJson($this->shop())->assertJsonPath('data.membership.status', 'Expired')->assertJsonPath('data.problem', null);
        $this->join();
        $again = $membership->fresh();
        $this->assertSame([MembershipState::Active, '2027-03-17'], [$again->state(), $again->ends_on->toDateString()]);
        $this->assertSame(Stage::Member, $this->harry->fresh()->stage);
    }

    public function test_renewing_early_loses_no_paid_day(): void
    {
        $membership = $this->join();
        $this->at('2027-02-05');
        $url = $this->loginAs($this->parent)->postJson($this->shop(), ['plan_id' => $membership->membership_plan_id])->assertCreated()->json('data.url');
        $this->post($url, ['result' => 'paid']);
        $this->assertSame(['2027-01-11', '2027-03-10'], [$membership->refresh()->starts_on->toDateString(), $membership->ends_on->toDateString()]);
    }

    public function test_changing_the_plan_counts_from_the_next_payment(): void
    {
        $membership = $this->join();
        $this->loginAs($this->parent)->postJson("{$this->shop()}/change", ['plan_id' => $this->plan('Court Membership')->id])->assertOk()->assertJsonPath('data.membership.plan', 'Junior Performance Plan')->assertJsonPath('data.membership.next_plan', 'Court Membership');

        $this->at('2027-02-08');
        app(Memberships::class)->daily();
        $payment = Payment::where('player_id', $this->harry->id)->where('status', 'pending')->sole();
        $this->assertSame('Court Membership for Harry Evans', $payment->description);
        app(Payments::class)->settle($payment, PaymentMethod::Cash);
        $this->assertSame(['Court Membership', null], [$membership->refresh()->plan_name, $membership->next_plan_id]);
    }

    public function test_cancelling_and_changing_the_mind(): void
    {
        $membership = $this->join();
        $class = Programme::where('name', 'Junior Improvers')->sole();
        app(Bookings::class)->enrol($class, $this->harry->fresh(), notify: false);
        $coming = fn () => $this->harry->bookings()->live()->where('is_weekly', true)->whereHas('session', fn ($session) => $session->upcoming())->count();
        $all = $coming();

        $this->loginAs($this->parent)->postJson("{$this->shop()}/cancel")->assertOk()->assertJsonPath('data.membership.last_day', '2027-02-10')->assertJsonPath('data.membership.cancelled', true)->assertJsonPath('data.membership.status', 'Active');
        $this->assertLessThan($all, $coming());
        $this->postJson("{$this->shop()}/cancel")->assertConflict();
        $this->postJson("{$this->shop()}/keep")->assertOk()->assertJsonPath('data.membership.cancelled', false);
        $this->assertSame($all, $coming());

        $this->postJson("{$this->shop()}/cancel")->assertOk();
        $this->at('2027-02-11');
        app(Memberships::class)->daily();
        $this->assertSame([MembershipState::Cancelled, Stage::Lapsed], [$membership->refresh()->state(), $this->harry->fresh()->stage]);
    }

    public function test_a_stripe_subscription_from_start_to_end(): void
    {
        $this->fakeStripe(['checkout/sessions' => ['id' => 'cs_1', 'object' => 'checkout.session', 'url' => 'https://checkout.stripe.com/c/pay/cs_1', 'payment_status' => 'unpaid']]);
        $this->loginAs($this->parent)->postJson($this->shop(), ['plan_id' => $this->plan('Junior Performance Plan')->id])->assertJsonPath('data.url', 'https://checkout.stripe.com/c/pay/cs_1');
        $this->assertSame('subscription', $this->stripeCalls[0][1]['mode']);

        $this->webhook('checkout.session.completed', ['id' => 'cs_1', 'object' => 'checkout.session', 'payment_status' => 'paid', 'customer' => 'cus_1', 'subscription' => 'sub_1', 'invoice' => 'in_1'])->assertNoContent();
        $membership = $this->harry->membership()->sole();
        $this->assertSame(['sub_1', true, '2027-02-10'], [$membership->stripe_subscription_id, $membership->auto_renews, $membership->ends_on->toDateString()]);

        // The first invoice belongs to the payment that is already here. The second one is the renewal, and it comes twice.
        $invoice = fn (string $id, string $from, string $to) => ['id' => $id, 'object' => 'invoice', 'number' => "A-{$id}", 'amount_paid' => 5500, 'amount_due' => 5500, 'hosted_invoice_url' => null, 'parent' => ['subscription_details' => ['subscription' => 'sub_1']],
            'lines' => ['data' => [['period' => ['start' => Carbon::parse($from)->timestamp, 'end' => Carbon::parse($to)->timestamp]]]]];
        $this->webhook('invoice.paid', $invoice('in_1', '2027-01-11', '2027-02-11'))->assertNoContent();
        $this->assertSame(1, $this->harry->payments()->count());

        $this->at('2027-02-11');
        $this->webhook('invoice.payment_failed', $invoice('in_2', '2027-02-11', '2027-03-11'))->assertNoContent();
        $this->assertSame(PaymentStatus::Failed, $this->harry->payments()->latest('id')->first()->status);
        $this->assertTrue($this->parent->notices()->where('kind', 'payment')->where('title', 'A payment did not work')->exists());

        $this->webhook('invoice.paid', $invoice('in_2', '2027-02-11', '2027-03-11'))->assertNoContent();
        $this->webhook('invoice.paid', $invoice('in_2', '2027-02-11', '2027-03-11'))->assertNoContent();
        $this->assertSame([2, '2027-03-10', true], [$this->harry->payments()->where('status', 'paid')->count(), $membership->refresh()->ends_on->toDateString(), $membership->auto_renews]);

        // One full calendar month's notice: March ends in the period that goes until 10 April.
        $this->loginAs($this->parent)->getJson($this->shop())->assertJsonPath('data.last_day_if_cancelled', '2027-04-10')->assertJsonPath('data.problem', "Harry's membership renews by itself.");
        $this->stripeCalls = [];
        $this->postJson("{$this->shop()}/cancel")->assertOk()->assertJsonPath('data.membership.last_day', '2027-04-10');
        $this->assertSame('POST subscriptions/sub_1', $this->stripeCalls[0][0]);
        $this->assertSame('2027-04-11', Carbon::createFromTimestamp($this->stripeCalls[0][1]['cancel_at'])->toDateString());

        $this->at('2027-03-11');
        $this->webhook('invoice.paid', $invoice('in_3', '2027-03-11', '2027-04-11'))->assertNoContent();
        $this->assertSame(['2027-04-10', true], [$membership->refresh()->ends_on->toDateString(), $membership->cancelled_at !== null]);
        $this->at('2027-04-11');
        $this->webhook('customer.subscription.deleted', ['id' => 'sub_1', 'object' => 'subscription'])->assertNoContent();
        $this->assertSame(MembershipState::Cancelled, $membership->refresh()->state());
    }

    public function test_nothing_changes_when_stripe_refuses(): void
    {
        $membership = $this->join();
        $membership->update(['auto_renews' => true, 'stripe_subscription_id' => 'sub_1']);
        $this->fakeStripe(['subscriptions' => ['error' => ['type' => 'invalid_request_error', 'message' => 'No such subscription']]]);

        $this->loginAs($this->parent)->postJson("{$this->shop()}/cancel")->assertStatus(502)->assertJsonPath('code', 'payment_provider');
        $this->assertNull($membership->refresh()->cancelled_at);
    }

    public function test_guests_pay_for_each_session_and_members_do_not(): void
    {
        $dana = $this->player('Dana');
        $isla = $this->player('Isla');
        $isla->update(['date_of_birth' => '2010-05-05']);
        $session = Programme::where('name', 'Pickleball Social')->sole()->sessions()->upcoming()->orderBy('starts_at')->first();
        $body = fn (Player $player, int $price) => ['session_id' => $session->id, 'player_id' => $player->id, 'price_pence' => $price];

        $this->loginAs($isla->guardian->user);
        app(Bookings::class)->releaseAll($isla);
        $this->postJson('/api/bookings', $body($isla, 0))->assertConflict()->assertJsonPath('code', 'price_changed');
        $booking = $this->postJson('/api/bookings', $body($isla, 800))->assertCreated()->assertJsonPath('data.owes_payment', true)->json('data');

        $url = $this->postJson("/api/bookings/{$booking['id']}/pay")->assertCreated()->json('data.url');
        $this->post($url, ['result' => 'paid']);
        $this->getJson("/api/bookings/{$booking['id']}")->assertJsonPath('data.owes_payment', false);
        $this->postJson("/api/bookings/{$booking['id']}/pay")->assertConflict()->assertJsonPath('code', 'nothing_to_pay');

        $dana->membership->update(['ends_on' => '2027-02-28', 'session_limit' => null]);
        $this->loginAs($dana->guardian->user);
        $this->postJson('/api/bookings', $body($dana, 0))->assertCreated()->assertJsonPath('data.owes_payment', false);
        $this->postJson("/api/bookings/{$booking['id']}/pay")->assertNotFound();
    }

    public function test_the_admin_assigns_renews_and_cancels(): void
    {
        $this->loginAs($this->admin);
        $leo = $this->player('Leo');
        $url = "/api/admin/players/{$leo->id}/membership";
        $class = Programme::where('name', 'Junior Improvers')->value('id');

        $this->postJson($url, [])->assertJsonValidationErrors(['plan_id', 'method']);
        $this->postJson($url, ['plan_id' => $this->plan('Adult Plan')->id, 'method' => 'cash', 'starts_on' => '2026-09-01'])->assertJsonValidationErrors('starts_on');
        $page = $this->postJson($url, ['plan_id' => $this->plan('Junior Tots Plan')->id, 'programme_id' => $class, 'level' => 'improver', 'method' => 'bank_transfer', 'reference' => 'SCT Leo', 'starts_on' => '2027-01-04'])->assertOk()
            ->assertJsonPath('data.membership.starts_on', '2027-01-04')->assertJsonPath('data.membership.ends_on', '2027-02-03')->assertJsonPath('data.membership.level', 'improver')
            ->assertJsonPath('data.membership.classes.0.name', 'Junior Improvers')->assertJsonPath('data.payments.0.reference', 'SCT Leo')->json('data');
        $id = $page['membership']['id'];

        // A request sends the family a link and changes nothing until it is paid.
        $this->postJson($url, ['plan_id' => $this->plan('Junior Tots Plan')->id, 'method' => 'request'])->assertOk()->assertJsonPath('data.membership.ends_on', '2027-02-03')->assertJsonPath('data.payments.0.status', 'pending');
        $this->assertTrue($leo->guardian->user->notices()->where('title', "Your payment for Leo's membership")->exists());

        $this->patchJson("/api/admin/memberships/{$id}", ['level' => 'advanced', 'ends_on' => '2027-02-28'])->assertOk()->assertJsonPath('data.membership.ends_on', '2027-02-28');
        $this->postJson("/api/admin/memberships/{$id}/change", ['plan_id' => $this->plan('Court Membership')->id])->assertJsonPath('data.membership.next_plan', 'Court Membership');
        $this->postJson("/api/admin/memberships/{$id}/cancel", ['last_day' => '2027-01-01'])->assertJsonValidationErrors('last_day');
        $this->postJson("/api/admin/memberships/{$id}/cancel", ['last_day' => '2027-01-11'])->assertJsonPath('data.membership.cancelled', true);
        $this->postJson("/api/admin/memberships/{$id}/keep")->assertJsonPath('data.membership.cancelled', false);

        $this->getJson('/api/admin/memberships?state=due')->assertJsonCount(1, 'data')->assertJsonPath('data.0.player.name', 'Lily Nguyen');
        $this->getJson('/api/admin/memberships?state=overdue')->assertJsonPath('data.0.player.name', 'Dana Hughes');
        $this->getJson('/api/admin/memberships?state=expired')->assertJsonPath('data.0.player.name', 'Jan Kowalski');
        $this->getJson('/api/admin/memberships?search=ella')->assertJsonCount(1, 'data');
        $this->getJson('/api/admin/memberships?state=nonsense')->assertUnprocessable();
    }

    public function test_the_admin_follows_the_payments(): void
    {
        $this->loginAs($this->admin);
        $paid = $this->getJson('/api/admin/payments?status=paid')->assertOk()->json();
        $this->assertSame(array_sum(array_column($paid['data'], 'amount_pence')), $paid['paid_pence']);
        $this->getJson('/api/admin/payments?status=paid&method=cash')->assertJsonCount(1, 'data');
        $this->getJson('/api/admin/payments?from=2027-01-11&to=2027-01-11&status=paid')->assertJsonCount(1, 'data')->assertJsonPath('data.0.player.name', 'Mia Morgan');
        $this->getJson('/api/admin/payments?search=ella')->assertJsonCount(1, 'data');

        $open = $this->getJson('/api/admin/payments?status=failed')->assertJsonCount(1, 'data')->json('data.0.id');
        $this->postJson("/api/admin/payments/{$open}/refund")->assertConflict();
        $this->postJson("/api/admin/payments/{$open}/paid", ['method' => 'online'])->assertJsonValidationErrors('method');
        $this->postJson("/api/admin/payments/{$open}/paid", ['method' => 'cash', 'paid_on' => '2027-01-10'])->assertOk()->assertJsonPath('data.status', 'paid');
        $this->assertSame('active', $this->player('Dana')->membership->state()->value);
        $this->postJson("/api/admin/payments/{$open}/cancel")->assertConflict();
        $this->postJson("/api/admin/payments/{$open}/refund")->assertOk()->assertJsonPath('data.status', 'refunded');
        $this->postJson("/api/admin/payments/{$open}/refund")->assertConflict();
    }

    public function test_the_demo_page_is_gone_with_real_keys_and_leads_nowhere_else(): void
    {
        $payment = app(Payments::class)->forPlan($this->harry, $this->plan('Adult Plan'));
        $page = "/payment/{$payment->token}/demo";
        $this->post("{$page}?back=https://evil.example/", ['result' => 'failed'])->assertRedirect(route('site.payment', $payment->token));
        $this->get("/payment/{$payment->token}?app=https://evil.example/")->assertOk()->assertDontSee('evil.example');
        $this->get('/payment/wrong')->assertNotFound();

        $this->fakeStripe();
        $this->get($page)->assertNotFound();
        $this->post($page, ['result' => 'paid'])->assertNotFound();
        $this->assertSame(0, $this->harry->membership()->count());
    }
}
