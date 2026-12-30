<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Mail\OrderMail;
use App\Mail\SessionRequestMail;
use App\Models\MembershipPlan;
use App\Models\Order;
use App\Models\Page;
use App\Models\SessionRequest;
use App\Models\User;
use App\Support\PageText;
use Database\Seeders\ClubSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use Stripe\ApiRequestor;
use Stripe\HttpClient\ClientInterface;
use Tests\TestCase;

class WebsiteTest extends TestCase
{
    use RefreshDatabase;

    private const FORM = [
        'first_name' => 'Eli', 'last_name' => 'Barnes', 'gender' => 'male', 'date_of_birth' => '1990-04-02', 'email' => 'eli@example.com', 'phone' => '07700 900111',
        'emergency_name' => 'Pat Barnes', 'emergency_phone' => '07700 900222', 'medical' => 'Asthma', 'photo_consent' => '1', 'terms' => '1',
    ];

    private const REQUEST = [
        'programme' => 'Pickleball', 'first_name' => 'Erin', 'last_name' => 'Lane', 'email' => 'erin@example.com', 'phone' => '07700 900333', 'experience' => 'None', 'days' => ['Mondays', 'Fridays'],
    ];

    /** What the pretend Stripe answers, and every call it received. */
    private array $stripeAnswer = [200, []];

    private array $stripeCalls = [];

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->seed(ClubSeeder::class);
        config(['services.stripe' => ['secret' => null, 'webhook_secret' => 'whsec_test']]);

        ApiRequestor::setHttpClient(new class($this->stripeAnswer, $this->stripeCalls) implements ClientInterface
        {
            public function __construct(private array &$answer, private array &$calls) {}

            public function request($method, $absUrl, $headers, $params, $hasFile, $apiMode = 'v1', $maxNetworkRetries = null): array
            {
                $this->calls[] = compact('method', 'absUrl', 'params');

                return [json_encode($this->answer[1]), $this->answer[0], []];
            }
        });
    }

    protected function tearDown(): void
    {
        ApiRequestor::setHttpClient(null);
        parent::tearDown();
    }

    public function test_every_page_opens(): void
    {
        foreach (['/' => 'Tennis for everyone', '/group-coaching' => 'Book your free session', '/membership' => '£23', '/membership/pickleball-plan' => 'Pickleball Plan', '/about' => 'About us', '/contact' => '07956 493529', '/terms' => 'Governing law', '/privacy-policy' => 'Stripe', '/refund-policy' => 'How to cancel'] as $url => $text) {
            $this->get($url)->assertOk()->assertSee($text);
        }

        $this->get('/nothing-here')->assertNotFound()->assertSee('We cannot find that page');
        $this->get('/product/pickleball-plan')->assertRedirect('/membership/pickleball-plan');
        $this->getJson('/api/nothing-here')->assertNotFound()->assertJsonStructure(['message']);
    }

    public function test_page_text_becomes_safe_html(): void
    {
        $this->assertSame(
            '<p>Hello &lt;b&gt;</p><h2>Rules</h2><p>Read:</p><ul><li>One</li><li>Mail <a href="mailto:a@b.co">a@b.co</a></li></ul><p>End.</p>',
            (string) PageText::html("Hello <b>\n\nRules\nRead:\n- One\n- Mail a@b.co\nEnd."),
        );
    }

    public function test_the_club_seeder_never_undoes_a_change(): void
    {
        Page::where('slug', 'about')->update(['body' => 'Our own text']);
        MembershipPlan::where('slug', 'adult-plan')->update(['price_pence' => 5000]);
        $this->seed(ClubSeeder::class);

        $this->assertSame('Our own text', Page::where('slug', 'about')->value('body'));
        $this->assertSame(5000, (int) MembershipPlan::where('slug', 'adult-plan')->value('price_pence'));
        $this->assertSame(5, MembershipPlan::count());
    }

    public function test_someone_asks_for_a_free_session(): void
    {
        $this->post('/group-coaching', self::REQUEST)->assertRedirect('/group-coaching#free-session')->assertSessionHas('sent');

        $entry = SessionRequest::sole();
        $this->assertSame(['Erin Lane', '+447700900333', 'Mondays, Fridays', 'new'], [$entry->name, $entry->phone, $entry->days, $entry->status]);
        Mail::assertSent(SessionRequestMail::class, fn ($mail) => $mail->hasTo('erin@example.com') && ! $mail->forClub);
        Mail::assertSent(SessionRequestMail::class, fn ($mail) => $mail->hasTo('tennisspelthorne@gmail.com') && $mail->forClub);
        Mail::assertSentCount(2);
        $mail = new SessionRequestMail($entry, forClub: true);
        $mail->assertSeeInHtml('Mondays, Fridays');
        $mail->assertSeeInText('Mondays, Fridays');
    }

    public function test_the_free_session_form_refuses_mistakes_and_robots(): void
    {
        $this->post('/group-coaching', [...self::REQUEST, 'days' => ['Someday'], 'phone' => 'abc', 'programme' => 'Golf'])->assertSessionHasErrors(['days.0', 'phone', 'programme']);
        $this->post('/group-coaching', [])->assertSessionHasErrors(['first_name', 'last_name', 'email', 'phone', 'programme', 'experience', 'days']);
        $this->post('/group-coaching', [...self::REQUEST, 'website' => 'https://spam.example'])->assertSessionHas('sent');
        $this->assertSame(0, SessionRequest::count());

        foreach (range(1, 6) as $try) {
            $answer = $this->from('/group-coaching')->post('/group-coaching', []);
        }
        $answer->assertRedirect('/group-coaching')->assertSessionHas('problem');
    }

    public function test_without_stripe_the_club_arranges_the_payment(): void
    {
        $this->get('/membership/adult-plan')->assertSee('Nothing is charged now');
        $order = $this->buy();

        $this->assertSame(OrderStatus::Requested, $order->status);
        $this->assertSame([4400, 'Asthma', '+447700900222', true, false], [$order->price_pence, $order->medical, $order->emergency_phone, $order->photo_consent, $order->marketing_consent]);
        $this->assertStringNotContainsString('Asthma', DB::table('orders')->value('medical'));
        $this->get("/order/{$order->token}")->assertOk()->assertSee('Nothing has been charged yet')->assertSee($order->code);
        $this->get('/order/wrong')->assertNotFound();
        Mail::assertSentCount(2);
        $this->assertSame([], $this->stripeCalls);
        $mail = new OrderMail($order, forClub: false);
        $mail->assertSeeInHtml('£44 a month');
        $mail->assertSeeInText('£44 a month');
    }

    public function test_a_child_needs_a_guardian_and_a_plan_must_be_on_sale(): void
    {
        $child = [...self::FORM, 'date_of_birth' => now()->subYears(9)->toDateString()];
        $this->post('/membership/junior-tots-plan', $child)->assertSessionHasErrors('guardian_name');
        $this->post('/membership/junior-tots-plan', [...self::FORM, 'date_of_birth' => 'soon', 'terms' => null, 'medical' => ''])->assertSessionHasErrors(['date_of_birth', 'terms', 'medical']);
        $this->post('/membership/junior-tots-plan', [...$child, 'guardian_name' => 'Karen Barnes'])->assertSessionHasNoErrors();
        $this->assertSame('Karen Barnes', Order::sole()->contact_name);

        MembershipPlan::where('slug', 'adult-plan')->update(['is_active' => false]);
        $this->get('/membership/adult-plan')->assertNotFound();
        $this->post('/membership/adult-plan', self::FORM)->assertNotFound();
        $this->get('/membership')->assertDontSee('Adult Plan');
    }

    public function test_stripe_takes_the_payment_and_the_webhook_confirms_it_once(): void
    {
        $order = $this->buyOnline();
        $this->assertSame(OrderStatus::Pending, $order->status);
        Mail::assertNothingSent();

        $sent = $this->stripeCalls[0]['params'];
        $this->assertSame('subscription', $sent['mode']);
        $this->assertSame(['currency' => 'gbp', 'unit_amount' => 4400, 'product_data' => ['name' => 'Adult Plan'], 'recurring' => ['interval' => 'month', 'interval_count' => 1]], $sent['line_items'][0]['price_data']);

        $this->webhook('checkout.session.completed', ['id' => 'cs_1', 'object' => 'checkout.session', 'payment_status' => 'unpaid'])->assertNoContent();
        $this->assertSame(OrderStatus::Pending, $order->refresh()->status);

        $paid = ['id' => 'cs_1', 'object' => 'checkout.session', 'payment_status' => 'paid', 'customer' => 'cus_1', 'subscription' => 'sub_1'];
        $this->webhook('checkout.session.completed', $paid)->assertNoContent();
        $this->webhook('checkout.session.completed', $paid)->assertNoContent();

        $order->refresh();
        $this->assertSame([OrderStatus::Active, 'cus_1', 'sub_1'], [$order->status, $order->stripe_customer_id, $order->stripe_subscription_id]);
        Mail::assertSentCount(2);
        $this->get("/order/{$order->token}")->assertSee('Your payment has arrived');

        $invoice = ['id' => 'in_1', 'object' => 'invoice', 'parent' => ['subscription_details' => ['subscription' => 'sub_1']]];
        $this->webhook('invoice.payment_failed', $invoice);
        $this->assertSame(OrderStatus::PaymentFailed, $order->refresh()->status);
        $this->webhook('invoice.paid', $invoice);
        $this->assertSame(OrderStatus::Active, $order->refresh()->status);
        $this->webhook('customer.subscription.deleted', ['id' => 'sub_1', 'object' => 'subscription']);
        $this->assertSame(OrderStatus::Cancelled, $order->refresh()->status);
    }

    public function test_the_thank_you_page_asks_stripe_when_the_webhook_is_late(): void
    {
        $order = $this->buyOnline();
        $this->stripeAnswer = [200, ['id' => 'cs_1', 'object' => 'checkout.session', 'payment_status' => 'paid', 'customer' => 'cus_1', 'subscription' => 'sub_1']];

        $this->get("/order/{$order->token}")->assertSee('Your payment has arrived');
        $this->assertSame(OrderStatus::Active, $order->refresh()->status);
    }

    public function test_nothing_is_kept_when_stripe_does_not_answer(): void
    {
        config(['services.stripe.secret' => 'sk_test_1']);
        $this->stripeAnswer = [401, ['error' => ['type' => 'invalid_request_error', 'message' => 'Invalid API Key provided']]];

        $this->from('/membership/adult-plan')->post('/membership/adult-plan', self::FORM)->assertRedirect('/membership/adult-plan')->assertSessionHas('problem');
        $this->assertSame(0, Order::count());
    }

    public function test_a_webhook_without_the_right_signature_is_refused(): void
    {
        $this->buyOnline();
        $this->webhook('checkout.session.completed', ['id' => 'cs_1', 'object' => 'checkout.session', 'payment_status' => 'paid'], 'whsec_wrong')->assertBadRequest();
        $this->assertSame(OrderStatus::Pending, Order::sole()->status);
    }

    public function test_the_admin_follows_up_requests_and_orders(): void
    {
        $this->post('/group-coaching', self::REQUEST);
        $order = $this->buy();
        $this->loginAs(User::factory()->admin()->create());

        $id = $this->getJson('/api/admin/session-requests?status=new&search=erin')->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Erin Lane')->json('data.0.id');
        $this->putJson("/api/admin/session-requests/{$id}", ['status' => 'booked', 'notes' => 'Friday 9:30'])->assertOk()->assertJsonPath('data.status', 'booked');
        $this->putJson("/api/admin/session-requests/{$id}", ['status' => 'lost'])->assertJsonValidationErrors('status');

        $this->getJson('/api/admin/orders?search=barnes')->assertJsonPath('data.0.status_label', 'Payment to arrange')->assertJsonMissingPath('data.0.medical');
        $this->getJson("/api/admin/orders/{$order->id}")->assertJsonPath('data.medical', 'Asthma')->assertJsonPath('data.date_of_birth', '1990-04-02');
        $this->putJson("/api/admin/orders/{$order->id}", ['status' => 'active'])->assertJsonPath('data.status', 'active');
        $this->assertNotNull($order->refresh()->paid_at);

        $order->update(['stripe_session_id' => 'cs_9']);
        $this->putJson("/api/admin/orders/{$order->id}", ['status' => 'cancelled'])->assertJsonPath('code', 'paid_online');
    }

    public function test_the_app_gets_the_plans_on_sale(): void
    {
        $this->getJson('/api/plans')->assertOk()->assertJsonCount(5, 'data')->assertJsonPath('data.3.path', '/membership/pickleball-plan')->assertJsonPath('data.3.price', '£23')->assertJsonPath('data.3.features.1', 'Any day of the week, all year round');
    }

    private function buy(): Order
    {
        $this->post('/membership/adult-plan', self::FORM)->assertSessionHasNoErrors()->assertRedirect();

        return Order::sole();
    }

    private function buyOnline(): Order
    {
        config(['services.stripe.secret' => 'sk_test_1']);
        $this->stripeAnswer = [200, ['id' => 'cs_1', 'object' => 'checkout.session', 'url' => 'https://checkout.stripe.com/c/pay/cs_1']];
        $this->post('/membership/adult-plan', self::FORM)->assertRedirect('https://checkout.stripe.com/c/pay/cs_1');

        return Order::sole();
    }

    private function webhook(string $type, array $object, string $secret = 'whsec_test'): TestResponse
    {
        $body = json_encode(['id' => 'evt_1', 'object' => 'event', 'type' => $type, 'data' => ['object' => $object]]);
        $time = time();

        return $this->call('POST', '/stripe/webhook', server: ['HTTP_STRIPE_SIGNATURE' => "t={$time},v1=".hash_hmac('sha256', "{$time}.{$body}", $secret)], content: $body);
    }
}
