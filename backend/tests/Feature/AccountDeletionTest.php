<?php

namespace Tests\Feature;

use App\Enums\PaymentStatus;
use App\Mail\NoticeMail;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Guardian;
use App\Models\Membership;
use App\Models\Notice;
use App\Models\Payment;
use App\Models\Player;
use App\Models\User;
use App\Services\Accounts;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Tests\FakesStripe;
use Tests\TestCase;

/** Apple, Google and the data protection law ask for this. */
class AccountDeletionTest extends TestCase
{
    use FakesStripe, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        Storage::fake('local');
        $this->withoutDefer();
        $this->seed();
    }

    private function parent(string $email): User
    {
        return User::where('email', $email)->sole();
    }

    public function test_a_parent_deletes_the_family_and_only_the_payments_stay(): void
    {
        $alex = $this->parent('alex.morgan@example.com');
        [$mia, $leo] = $alex->guardian->players()->with('user')->orderBy('id')->get();
        app(Accounts::class)->enablePlayerLogin($leo, 'tennis-ball-1');
        Storage::disk('local')->put('photos/mia.jpg', 'x');
        $mia->update(['photo_path' => 'photos/mia.jpg']);
        $paid = Payment::where('player_id', $mia->id)->where('status', PaymentStatus::Paid)->firstOrFail();
        $seats = ClubSession::whereHas('bookings', fn ($booking) => $booking->live()->whereIn('player_id', [$mia->id, $leo->id]))->pluck('seats_taken', 'id');
        $this->assertNotEmpty($seats);

        $this->loginAs($alex)->postJson('/api/profile/delete', ['password' => 'wrong'])->assertJsonValidationErrors('password');
        $this->loginAs($alex)->postJson('/api/profile/delete')->assertJsonValidationErrors('password');
        $this->assertModelExists($alex);

        $this->loginAs($alex)->postJson('/api/profile/delete', ['password' => 'password'])->assertOk();

        $this->assertModelMissing($alex);
        $this->assertModelMissing($mia);
        $this->assertModelMissing($leo);
        $this->assertSame(0, User::where('first_name', 'Leo')->where('last_name', 'Morgan')->count());
        $this->assertSame(0, Booking::whereIn('player_id', [$mia->id, $leo->id])->count() + Membership::where('player_id', $mia->id)->count() + Notice::where('user_id', $alex->id)->count());
        $this->assertSame(0, DB::table('personal_access_tokens')->where('tokenable_id', $alex->id)->count());
        Storage::disk('local')->assertMissing('photos/mia.jpg');
        foreach ($seats as $id => $before) {
            $this->assertSame(Booking::where('club_session_id', $id)->live()->count(), ClubSession::find($id)->seats_taken);
            $this->assertLessThan($before, ClubSession::find($id)->seats_taken);
        }

        $paid->refresh();
        $this->assertSame([PaymentStatus::Paid, 'Alex Morgan', null, null], [$paid->status, $paid->payer_name, $paid->payer_email, $paid->player_id]);
        $this->assertStringNotContainsString('Mia', $paid->description);
        $this->assertSame(0, Payment::where('payer_name', 'Alex Morgan')->whereIn('status', [PaymentStatus::Pending, PaymentStatus::Failed])->count());
        Mail::assertSent(NoticeMail::class, fn (NoticeMail $mail) => $mail->hasTo('alex.morgan@example.com') && $mail->heading === 'Your account is deleted' && ! str_contains($mail->render(), '#app'));

        // The address is free again, and the club's lists still open.
        $this->app['auth']->forgetGuards();
        $admin = $this->parent(config('club.demo_admin.email'));
        foreach (['payments', 'reports', 'memberships', 'bookings', 'dashboard', 'orders'] as $page) {
            $this->loginAs($admin)->getJson("/api/admin/{$page}")->assertOk();
        }
        config(['services.stripe.demo' => true]);
        $this->loginAs($admin)->postJson("/api/admin/payments/{$paid->id}/refund")->assertOk();
    }

    public function test_the_card_is_stopped_first_and_nothing_is_deleted_if_stripe_does_not_answer(): void
    {
        $membership = Membership::with('player.guardian.user')->firstOrFail();
        $membership->update(['stripe_subscription_id' => 'sub_9', 'auto_renews' => true]);
        $parent = $membership->player->guardian->user;

        $this->fakeStripe(['subscriptions/sub_9' => ['error' => ['message' => 'No']]]);
        $this->loginAs($parent)->postJson('/api/profile/delete', ['password' => 'password'])->assertStatus(502);
        $this->assertModelExists($parent);
        $this->assertModelExists($membership);

        $this->stripe = [];
        $this->fakeStripe();
        $this->loginAs($parent)->postJson('/api/profile/delete', ['password' => 'password'])->assertOk();
        $this->assertContains('DELETE subscriptions/sub_9', array_column($this->stripeCalls, 0));
        $this->assertModelMissing($parent);
    }

    public function test_people_without_a_password_only_confirm(): void
    {
        $parent = $this->parent('taylor.evans@example.com');
        $parent->update(['password' => null]);
        $this->loginAs($parent)->postJson('/api/profile/delete')->assertOk();
        $this->assertModelMissing($parent);
    }

    public function test_the_club_deletes_a_family_that_asks_by_email(): void
    {
        $guardian = Guardian::whereHas('players')->firstOrFail();
        $coach = User::where('email', 'rachel.stone@example.com')->sole();
        $this->loginAs($coach)->deleteJson("/api/admin/parents/{$guardian->id}")->assertForbidden();
        $this->loginAs($coach)->postJson('/api/profile/delete', ['password' => 'password'])->assertForbidden();

        $this->loginAs($this->parent(config('club.demo_admin.email')))->deleteJson("/api/admin/parents/{$guardian->id}")->assertOk();
        $this->assertModelMissing($guardian);
        $this->assertSame(0, Player::where('guardian_id', $guardian->id)->count());
    }

    public function test_the_website_explains_it_for_the_app_stores(): void
    {
        $this->get('/delete-account')->assertOk()->assertSee('Delete account')->assertSee('What stays');
        $this->get('/')->assertSee('/delete-account');
    }

    public function test_the_admin_changes_the_password_and_other_logins_end(): void
    {
        $admin = $this->parent(config('club.demo_admin.email'));
        $other = $admin->createToken('old')->plainTextToken;
        $this->loginAs($admin)->putJson('/api/admin/password', ['current_password' => config('club.demo_admin.password'), 'password' => 'short-one'])->assertJsonValidationErrors('password');
        $this->loginAs($admin)->putJson('/api/admin/password', ['current_password' => config('club.demo_admin.password'), 'password' => 'a-longer-password'])->assertOk();
        $this->app['auth']->forgetGuards();
        $this->withToken($other)->getJson('/api/admin/me')->assertUnauthorized();
        $this->postJson('/api/admin/login', ['email' => $admin->email, 'password' => 'a-longer-password'])->assertOk();
    }

    public function test_pages_tell_browsers_to_be_strict(): void
    {
        $this->get('/')->assertHeader('X-Content-Type-Options', 'nosniff')->assertHeader('Content-Security-Policy', "frame-ancestors 'self'");
        $this->getJson('/api/health')->assertHeader('X-Content-Type-Options', 'nosniff')->assertHeaderMissing('Strict-Transport-Security');
    }
}
