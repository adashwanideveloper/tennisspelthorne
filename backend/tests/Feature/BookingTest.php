<?php

namespace Tests\Feature;

use App\Enums\Stage;
use App\Mail\NoticeMail;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Coach;
use App\Models\Membership;
use App\Models\Player;
use App\Models\Programme;
use App\Models\User;
use App\Services\Bookings;
use App\Services\Reminders;
use App\Services\Timetable;
use App\Support\ApiError;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class BookingTest extends TestCase
{
    use RefreshDatabase;

    private User $parent;

    private User $admin;

    private Player $leo;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        // A Monday morning in winter, so every weekday and the seeded history are always the same.
        $this->travelTo(Carbon::parse('2027-01-11 09:00', 'Europe/London'));
        $this->seed();
        // The seeder sets the clock itself.
        $this->travelTo(Carbon::parse('2027-01-11 09:00', 'Europe/London'));
        $this->parent = User::where('email', 'alex.morgan@example.com')->sole();
        $this->admin = User::where('email', config('club.demo_admin.email'))->sole();
        $this->leo = Player::where('first_name', 'Leo')->sole();
    }

    private function nextOf(string $programme, int $skip = 0): ClubSession
    {
        return ClubSession::with('programme')->whereHas('programme', fn ($query) => $query->where('name', $programme))->upcoming()->orderBy('starts_at')->skip($skip)->firstOrFail();
    }

    private function book(ClubSession $session, Player $player, int $price = 0)
    {
        return $this->postJson('/api/bookings', ['session_id' => $session->id, 'player_id' => $player->id, 'price_pence' => $price]);
    }

    private function seats(ClubSession $session): int
    {
        $this->assertSame(Booking::live()->where('club_session_id', $session->id)->count(), $session->fresh()->seats_taken, 'The number of seats must match the bookings.');

        return $session->fresh()->seats_taken;
    }

    public function test_parent_finds_trials_for_the_age_of_the_child_in_the_next_three_weeks(): void
    {
        $sessions = collect($this->loginAs($this->parent)->getJson("/api/sessions?kind=trial&player_id={$this->leo->id}")->assertOk()->assertJsonPath('data.notice', null)->json('data.sessions'));

        // Leo is 11: no tots and no adults.
        $this->assertEqualsCanonicalizing(['Junior Trial', 'Junior Trial Staines'], $sessions->pluck('name')->unique()->values()->all());
        $this->assertSame(6, $sessions->count());
        $this->assertTrue($sessions->every(fn ($session) => $session['date'] < '2027-02-01'));
        $this->assertSame($sessions->pluck('starts_at')->sort()->values()->all(), $sessions->pluck('starts_at')->all());

        $full = $sessions->firstWhere('name', 'Junior Trial');
        $this->assertSame(['open', '£10', 0, 4, '10:00 to 11:00'], [$full['state'], $full['price'], $full['free_left'], $full['seats_left'], $full['times']]);
        $this->assertSame('Free', $sessions->firstWhere('name', 'Junior Trial Staines')['price']);
    }

    public function test_booking_a_trial_reserves_the_seat_and_starts_a_provisional_membership(): void
    {
        $session = $this->nextOf('Junior Trial Staines');
        $this->loginAs($this->parent);

        $booking = $this->book($session, $this->leo)->assertCreated()->assertJsonPath('data.status', 'Trial Place Reserved')->json('data');
        $this->assertMatchesRegularExpression('/^TRL-\d{6}$/', $booking['code']);
        $this->assertSame(1, $this->seats($session));
        $this->getJson("/api/children/{$this->leo->id}")->assertJsonPath('data.status', 'Provisional Member');
        Mail::assertSent(NoticeMail::class, fn (NoticeMail $mail) => $mail->hasTo('alex.morgan@example.com') && $mail->facts['Trial Booking ID'] === $booking['code'] && ! str_contains($mail->render(), 'Log in with a code'));
        $this->getJson('/api/overview')->assertJsonPath('data.unread', 3)->assertJsonFragment(['code' => $booking['code']]);

        // The same session again, and another trial while this one is waiting.
        $this->book($session, $this->leo)->assertConflict()->assertJsonPath('code', 'booked');
        $this->book($this->nextOf('Junior Trial Staines', 1), $this->leo)->assertConflict();
        $this->assertSame(1, $this->seats($session));
        $this->assertSame(1, $this->leo->bookings()->count());
    }

    public function test_the_first_five_are_free_and_a_changed_price_must_be_seen_first(): void
    {
        $session = $this->nextOf('Junior Trial');
        $this->assertSame([0, 0, 0, 0, 0, 1000], $session->bookings()->orderBy('id')->pluck('price_pence')->all());

        $this->loginAs($this->parent);
        $this->book($session, $this->leo)->assertConflict()->assertJsonPath('code', 'price_changed');
        $this->assertSame(6, $this->seats($session));
        $this->assertSame(Stage::Registered, $this->leo->fresh()->stage);

        $this->book($session, $this->leo, 1000)->assertCreated()->assertJsonPath('data.owes_payment', true);

        // A free place that is given back is free for the next child.
        app(Bookings::class)->cancel($session->bookings()->with('session.programme', 'player')->where('price_pence', 0)->first(), Bookings::CLUB);
        $this->assertSame(0, $session->fresh('programme')->nextPrice());
    }

    public function test_a_session_is_never_overbooked(): void
    {
        $session = $this->nextOf('Junior Trial');
        $session->update(['capacity' => 7]);
        $players = collect(['Kim', 'Lou', 'Max'])->map(fn ($name) => Player::create([
            ...$this->leo->only('guardian_id', 'last_name', 'sport_id', 'location_id', 'emergency_name', 'emergency_phone'), 'gender' => 'other', 'first_name' => $name, 'date_of_birth' => '2017-05-05', 'joined_on' => '2027-01-01',
        ]));

        $this->loginAs($this->parent);
        // Both have read the page while one place was left.
        $stale = ClubSession::with('programme')->find($session->id);
        $this->book($session, $players[0], 1000)->assertCreated();

        try {
            app(Bookings::class)->book($stale, $players[1]->load('guardian.user'), price: 1000);
            $this->fail('The last place was given away twice.');
        } catch (ApiError $error) {
            $this->assertStringContainsString('last place', $error->getResponse()->getContent());
        }

        $this->book($session, $players[2], 1000)->assertConflict()->assertJsonPath('code', 'full');
        $this->assertSame(7, $this->seats($session));
        // Nothing is left behind by the attempts that failed.
        $this->assertSame([Stage::Registered, Stage::Registered], [$players[1]->fresh()->stage, $players[2]->fresh()->stage]);
    }

    public function test_booking_rules_for_age_deadline_members_and_clashes(): void
    {
        $this->loginAs($this->parent);
        $mia = Player::where('first_name', 'Mia')->sole();

        $this->book($this->nextOf('Tots Trial'), $this->leo)->assertConflict()->assertJsonPath('message', 'This session is for Ages 3 to 6.');
        $this->book($this->nextOf('Junior Improvers'), $this->leo)->assertConflict()->assertJsonPath('message', 'This class is for active members.');
        $this->book($this->nextOf('Junior Trial Staines'), $mia)->assertConflict()->assertJsonPath('message', 'Mia is already a member. Please choose a class.');
        // Her plan has five sessions a month, and the weekly class takes them all.
        $this->book($this->nextOf('Junior Improvers'), $mia)->assertConflict()->assertJsonPath('message', 'Junior Tots Plan includes 5 sessions, and they are all booked.');
        $mia->membership->update(['session_limit' => null]);
        $this->book($this->nextOf('Junior Improvers'), $mia)->assertCreated()->assertJsonPath('data.status', 'Booked');

        // Another class at the same time.
        $clash = app(Timetable::class)->create([...$this->nextOf('Junior Improvers')->programme->only('kind', 'sport_id', 'location_id', 'level', 'age_min', 'age_max', 'open_to', 'capacity'), 'name' => 'Clash', 'weekly' => false, 'starts_on' => '2027-01-13', 'start_time' => '17:30', 'duration_minutes' => 60]);
        $this->book($clash->sessions()->sole(), $mia)->assertConflict()->assertJsonPath('message', 'Mia has Junior Improvers at this time.');

        $session = $this->nextOf('Junior Trial Staines');
        $this->travelTo($session->starts_at->copy()->subHour());
        $this->book($session, $this->leo)->assertConflict()->assertJsonPath('code', 'closed');
    }

    public function test_cancelling_gives_the_seat_back_until_the_deadline(): void
    {
        $session = $this->nextOf('Junior Trial Staines');
        $this->loginAs($this->parent);
        $id = $this->book($session, $this->leo)->json('data.id');

        $this->travelTo($session->starts_at->copy()->subHours(23));
        $this->getJson("/api/bookings/{$id}")->assertJsonPath('data.can_change', false);
        $this->postJson("/api/bookings/{$id}/cancel")->assertConflict()->assertJsonPath('code', 'too_late');

        $this->travelTo($session->starts_at->copy()->subHours(25));
        $this->postJson("/api/bookings/{$id}/cancel")->assertOk()->assertJsonPath('data.status', 'Cancelled');
        $this->postJson("/api/bookings/{$id}/cancel")->assertConflict();
        $this->assertSame(0, $this->seats($session));
        $this->assertSame(Stage::Registered, $this->leo->fresh()->stage);

        // And can book the same session again.
        $this->book($session, $this->leo)->assertCreated();
        $this->assertSame(1, $this->seats($session));
    }

    public function test_moving_keeps_the_booking_id_and_both_sessions_right(): void
    {
        [$first, $second] = [$this->nextOf('Junior Trial Staines'), $this->nextOf('Junior Trial Staines', 1)];
        $this->loginAs($this->parent);
        $booking = $this->book($first, $this->leo)->json('data');

        // While looking for another date, the trial that moves does not stand in the way.
        $this->getJson("/api/sessions?kind=trial&player_id={$this->leo->id}")->assertJsonPath('data.notice', 'Leo already has a trial. You can move or cancel it in My bookings.');
        $others = collect($this->getJson("/api/sessions?kind=trial&player_id={$this->leo->id}&booking_id={$booking['id']}")->assertJsonPath('data.notice', null)->json('data.sessions'));
        $this->assertSame(['booked', 'open'], [$others->firstWhere('id', $first->id)['state'], $others->firstWhere('id', $second->id)['state']]);
        $this->postJson("/api/bookings/{$booking['id']}/move", ['session_id' => $this->nextOf('Junior Improvers')->id, 'price_pence' => 0])->assertConflict();
        $this->postJson("/api/bookings/{$booking['id']}/move", ['session_id' => $second->id, 'price_pence' => 0])->assertOk()->assertJsonPath('data.code', $booking['code'])->assertJsonPath('data.session.id', $second->id);
        $this->assertSame([0, 1], [$this->seats($first), $this->seats($second)]);
        $this->assertSame(Stage::Provisional, $this->leo->fresh()->stage);
    }

    public function test_families_only_reach_their_own_bookings(): void
    {
        $theirs = Booking::live()->whereHas('player', fn ($player) => $player->where('first_name', 'Noah'))->first();
        $this->loginAs($this->parent);
        $this->getJson("/api/bookings/{$theirs->id}")->assertNotFound();
        $this->postJson("/api/bookings/{$theirs->id}/cancel")->assertNotFound();
        $this->postJson("/api/bookings/{$theirs->id}/move", ['session_id' => $this->nextOf('Junior Trial Staines')->id, 'price_pence' => 0])->assertNotFound();
        $this->getJson("/api/children/{$theirs->player_id}/journey")->assertNotFound();
        $this->getJson("/api/sessions?kind=trial&player_id={$theirs->player_id}")->assertNotFound();
        $this->book($this->nextOf('Junior Trial Staines'), $theirs->player)->assertNotFound();

        // A child sees their own bookings, but cannot book, cancel or read messages.
        $mia = Player::where('first_name', 'Mia')->sole();
        $this->loginAs($mia->user);
        $list = $this->getJson('/api/bookings')->assertOk()->json('data');
        $this->assertSame(['Mia Morgan'], array_values(array_unique(array_column(array_column($list, 'player'), 'name'))));
        $this->getJson('/api/overview')->assertOk()->assertJsonPath('data.offers', []);
        $this->postJson("/api/bookings/{$list[0]['id']}/cancel")->assertForbidden();
        $this->getJson('/api/notices')->assertForbidden();
    }

    public function test_from_attendance_to_an_approved_offer(): void
    {
        $session = $this->nextOf('Junior Trial Staines');
        $this->loginAs($this->parent);
        $booking = $this->book($session, $this->leo)->json('data');
        $marks = ['fitness' => 4, 'skill' => 3, 'coordination' => 4, 'stamina' => 5, 'discipline' => 4, 'learning' => 5, 'remarks' => 'A very good first session.'];

        $this->loginAs(User::where('email', 'marcus.bell@example.com')->sole());
        $url = "/api/coach/bookings/{$booking['id']}";
        $this->putJson("{$url}/attendance", ['attendance' => 'present'])->assertConflict()->assertJsonPath('code', 'early');

        $this->travelTo($session->ends_at->copy()->addHour());
        $this->assertContains($session->id, array_column($this->getJson('/api/coach/sessions')->assertOk()->json('data.to_finish'), 'id'));
        $this->putJson("{$url}/assessment", [...$marks, 'approved' => true, 'level' => 'improver'])->assertConflict()->assertJsonPath('code', 'not_present');
        $this->putJson("{$url}/attendance", ['attendance' => 'present'])->assertOk()->assertJsonPath('data.status', 'Assessment Pending');
        $this->putJson("{$url}/assessment", [...$marks, 'approved' => true])->assertJsonValidationErrors('level');
        $this->putJson("{$url}/assessment", ['approved' => true])->assertJsonValidationErrors(['fitness', 'remarks']);
        $this->putJson("{$url}/assessment", [...$marks, 'approved' => true, 'level' => 'improver'])->assertOk()->assertJsonPath('data.status', 'Approved');
        $this->assertNotContains($session->id, array_column($this->getJson('/api/coach/sessions')->json('data.to_finish'), 'id'));
        $this->putJson("{$url}/attendance", ['attendance' => 'absent'])->assertConflict();

        $this->loginAs($this->parent);
        $journey = $this->getJson("/api/children/{$this->leo->id}/journey")->assertOk()->assertJsonPath('data.status', 'Membership Offered')->json('data');
        $this->assertSame(['Improver', '2027-01-27', 5], [$journey['offer']['level'], $journey['offer']['expires_on'], count($journey['offer']['plans'])]);
        $this->assertSame(['Junior Improvers'], array_column($journey['offer']['classes'], 'name'));
        $this->assertArrayNotHasKey('files', $journey['assessment']);
        $this->getJson('/api/overview')->assertJsonPath('data.offers.0.name', 'Leo');
        Mail::assertSent(NoticeMail::class, fn (NoticeMail $mail) => $mail->heading === "Leo's trial is approved");

        // The coach has second thoughts: the offer goes, and only the club can open a new trial.
        $this->loginAs(User::where('email', 'marcus.bell@example.com')->sole());
        $this->putJson("{$url}/assessment", [...$marks, 'approved' => false])->assertOk()->assertJsonPath('data.assessment.level', null);
        $this->loginAs($this->parent);
        $this->getJson("/api/children/{$this->leo->id}/journey")->assertJsonPath('data.status', 'Journey Closed')->assertJsonPath('data.offer', null);
        $this->book($this->nextOf('Junior Trial Staines'), $this->leo)->assertConflict();

        $this->loginAs($this->admin)->postJson("/api/admin/players/{$this->leo->id}/another-trial")->assertOk()->assertJsonPath('data.stage', 'registered');
        $this->postJson("/api/admin/players/{$this->leo->id}/another-trial")->assertConflict();
        $this->loginAs($this->parent);
        $this->book($this->nextOf('Junior Trial Staines'), $this->leo)->assertCreated();

        // The old result is final now.
        $this->loginAs($this->admin)->putJson("/api/admin/bookings/{$booking['id']}/assessment", [...$marks, 'approved' => true, 'level' => 'improver'])->assertConflict()->assertJsonPath('code', 'final');
    }

    public function test_an_absent_child_can_book_another_trial(): void
    {
        $session = $this->nextOf('Junior Trial Staines');
        $this->loginAs($this->parent);
        $id = $this->book($session, $this->leo)->json('data.id');
        $this->travelTo($session->ends_at);

        $this->loginAs($this->admin)->putJson("/api/admin/bookings/{$id}/attendance", ['attendance' => 'absent'])->assertOk()->assertJsonPath('data.status', 'Missed');
        $this->loginAs($this->parent);
        $this->book($this->nextOf('Junior Trial Staines'), $this->leo)->assertCreated();
    }

    public function test_coaches_only_reach_their_own_sessions(): void
    {
        $rachel = User::where('email', 'rachel.stone@example.com')->sole();
        $token = $this->postJson('/api/auth/login', ['login' => 'rachel.stone@example.com', 'password' => 'password'])->assertOk()->assertJsonPath('data.user.role', 'coach')->json('data.token');
        $this->withToken($token);

        $data = $this->getJson('/api/coach/sessions')->assertOk()->json('data');
        $this->assertSame(['Rachel Stone'], array_values(array_unique(array_column($data['upcoming'], 'coach'))));
        $this->assertSame(['Junior Beginners', 'Junior Trial'], collect($data['weekly'])->pluck('name')->sort()->values()->all());
        $roster = $this->getJson('/api/coach/sessions/'.$this->nextOf('Junior Trial')->id)->assertOk()->assertJsonCount(6, 'data.bookings')->json('data.bookings.0');
        $this->assertNotEmpty($roster['player']['emergency_phone']);

        $marcus = $this->nextOf('Junior Trial Staines');
        $booking = app(Bookings::class)->book($marcus, $this->leo->load('guardian.user'));
        $this->getJson("/api/coach/sessions/{$marcus->id}")->assertNotFound();
        $this->putJson("/api/coach/bookings/{$booking->id}/attendance", ['attendance' => 'cancelled'])->assertNotFound();
        $this->getJson('/api/bookings')->assertForbidden();
        $this->getJson('/api/admin/bookings')->assertForbidden();

        $this->loginAs($this->parent)->getJson('/api/coach/sessions')->assertForbidden();
        $this->loginAs($rachel)->putJson('/api/coach/password', ['current_password' => 'password', 'password' => 'new-password'])->assertOk();
    }

    public function test_assessment_files_are_private(): void
    {
        Storage::fake('local');
        $booking = Booking::whereHas('assessment')->with('session')->firstOrFail();
        $coach = $booking->session->coach->user;
        $url = "/api/coach/bookings/{$booking->id}/files";

        $this->loginAs($coach)->postJson($url, ['file' => UploadedFile::fake()->create('virus.exe', 10)])->assertJsonValidationErrors('file');
        $file = $this->postJson($url, ['file' => UploadedFile::fake()->create('forehand.mp4', 100, 'video/mp4')])->assertCreated()->assertJsonPath('data.name', 'forehand.mp4')->json('data');
        $this->get($file['url'])->assertOk();
        $this->get(strtok($file['url'], '?'))->assertForbidden();

        $other = User::where('role', 'coach')->whereKeyNot($coach->id)->first();
        $this->loginAs($other)->deleteJson("/api/coach/files/{$file['id']}")->assertNotFound();
        $this->loginAs($coach)->deleteJson("/api/coach/files/{$file['id']}")->assertOk();
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_reminders_go_out_once_the_day_before(): void
    {
        $session = $this->nextOf('Junior Trial Staines');
        app(Bookings::class)->book($session, $this->leo->load('guardian.user'));
        $reminders = app(Reminders::class);

        $this->travelTo($session->starts_at->copy()->subHours(30));
        $reminders->send();
        $this->assertSame(0, $this->parent->notices()->where('kind', 'reminder')->where('body', 'like', '%16:00%')->count());

        $this->travelTo($session->starts_at->copy()->subHours(23));
        $this->artisan('club:hourly')->assertSuccessful();
        $this->artisan('club:hourly')->assertSuccessful();
        $this->assertSame(1, $this->parent->notices()->where('kind', 'reminder')->where('body', 'like', '%16:00%')->count());
    }

    public function test_weekly_classes_stay_filled_and_keep_their_time_when_the_clocks_change(): void
    {
        $class = Programme::where('name', 'Junior Beginners')->sole();
        $before = $class->sessions()->count();
        Membership::query()->update(['ends_on' => '2027-04-15', 'session_limit' => null]);
        $this->travelTo(Carbon::parse('2027-03-20 09:00', 'Europe/London'));
        app(Timetable::class)->keepFilled();

        $this->assertGreaterThan($before, $class->sessions()->count());
        $summer = $class->sessions()->where('held_on', '2027-04-05')->with('programme')->sole();
        $this->assertSame(['16:30 to 17:30', '15:30'], [$summer->times(), $summer->starts_at->format('H:i')]);
        // The batch: Jack, Lily and Mia.
        $this->assertSame(3, $this->seats($summer));
    }

    public function test_admin_creates_changes_and_cancels_a_class(): void
    {
        $form = [
            'kind' => 'trial', 'name' => 'Half-term Trial', 'sport_id' => $this->leo->sport_id, 'location_id' => $this->leo->location_id, 'coach_id' => Coach::value('id'), 'level' => 'beginner', 'age_min' => 8, 'age_max' => 12,
            'capacity' => 6, 'weekly' => false, 'starts_on' => '2027-01-20', 'start_time' => '10:00', 'duration_minutes' => 60, 'open_to' => 'all', 'free_places' => 5, 'price_pence' => 1000, 'booking_hours' => 2, 'cancel_hours' => 24,
        ];
        $this->loginAs($this->admin);
        $this->postJson('/api/admin/programmes', [...$form, 'age_max' => 5, 'starts_on' => 'soon', 'capacity' => 0])->assertJsonValidationErrors(['age_max', 'starts_on', 'capacity']);
        $this->postJson('/api/admin/programmes', [...$form, 'starts_on' => '2027-01-01'])->assertJsonValidationErrors('starts_on');
        // The form in the Admin Panel sends numbers as text.
        $form = array_map(fn ($value) => is_int($value) ? (string) $value : $value, $form);
        $id = $this->postJson('/api/admin/programmes', $form)->assertCreated()->assertJsonPath('data.coming_count', 1)->json('data.id');
        $session = ClubSession::where('programme_id', $id)->sole();

        // Without bookings, the day can still change.
        $this->putJson("/api/admin/programmes/{$id}", [...$form, 'starts_on' => '2027-01-21'])->assertOk();
        $session = ClubSession::where('programme_id', $id)->sole();
        $this->assertSame('2027-01-21', $session->held_on->toDateString());

        // Families book trials themselves, the club does not.
        $this->postJson('/api/admin/bookings', ['session_id' => $session->id, 'player_id' => $this->leo->id])->assertUnprocessable()->assertJsonPath('code', 'trial');
        $this->loginAs($this->parent);
        $this->book($session, $this->leo)->assertCreated();
        $this->loginAs($this->admin);
        $this->putJson("/api/admin/programmes/{$id}", [...$form, 'starts_on' => '2027-01-22'])->assertJsonValidationErrors('starts_on');
        $this->putJson("/api/admin/programmes/{$id}", [...$form, 'starts_on' => '2027-01-21', 'start_time' => '11:30'])->assertOk()->assertJsonPath('data.times', '11:30 to 12:30');
        $this->assertSame('11:30 to 12:30', $session->fresh()->times());
        $this->assertSame(1, $this->parent->notices()->where('kind', 'changed')->count());

        $this->postJson("/api/admin/calendar/{$session->id}/cancel", ['reason' => 'The court is flooded.'])->assertOk()->assertJsonPath('data.session.cancelled', true);
        $this->assertSame(0, $this->seats($session));
        $this->assertSame(Stage::Registered, $this->leo->fresh()->stage);
        $this->assertStringContainsString('flooded', $this->parent->notices()->where('kind', 'cancelled')->sole()->body);
    }

    public function test_weekly_players_join_and_leave_a_class(): void
    {
        $class = Programme::where('name', 'Junior Improvers')->sole();
        $first = $this->nextOf('Junior Improvers');
        $first->update(['capacity' => 0]);
        $this->loginAs($this->admin);

        // A full date is skipped, and the answer says so.
        $answer = $this->postJson("/api/admin/programmes/{$class->id}/players", ['player_id' => $this->leo->id])->assertCreated()->json('data');
        $this->assertSame($answer['dates'] - 1, $answer['booked']);
        $this->putJson("/api/admin/calendar/{$this->nextOf('Junior Improvers', 1)->id}", ['coach_id' => null, 'capacity' => '1'])->assertOk()->assertJsonPath('data.session.coach', null);

        $this->deleteJson("/api/admin/programmes/{$class->id}/players/{$this->leo->id}")->assertOk();
        $this->assertSame(0, $this->leo->bookings()->live()->count());
        $this->assertSame(0, $this->seats($this->nextOf('Junior Improvers', 1)));
        $this->postJson('/api/admin/programmes/'.$this->nextOf('Tots Trial')->programme_id.'/players', ['player_id' => $this->leo->id])->assertConflict();
    }

    public function test_a_player_who_is_switched_off_gives_back_all_seats(): void
    {
        $session = $this->nextOf('Junior Beginners');
        $taken = $this->seats($session);
        $this->loginAs($this->admin)->patchJson("/api/admin/parents/{$this->parent->guardian->id}/status", ['is_active' => false])->assertOk();
        $this->assertSame($taken - 1, $this->seats($session));
    }

    public function test_admin_lists_filters_and_payments(): void
    {
        $this->loginAs($this->admin);
        $this->getJson('/api/admin/calendar?from=2027-01-11&to=2027-01-17')->assertOk()->assertJsonCount(11, 'data');
        $this->getJson('/api/admin/calendar?from=2027-01-11&to=2027-06-17')->assertUnprocessable();
        $this->getJson('/api/admin/bookings?status=to_assess')->assertJsonCount(1, 'data')->assertJsonPath('data.0.player.name', 'Hanna Kowalski');
        $this->getJson('/api/admin/bookings?search=rohan')->assertJsonCount(1, 'data');
        $id = $this->getJson('/api/admin/bookings?status=to_pay')->assertJsonCount(1, 'data')->json('data.0.id');
        $this->putJson("/api/admin/bookings/{$id}/paid", ['paid' => true])->assertJsonPath('data.owes_payment', false);
        $this->getJson('/api/admin/bookings?status=to_pay')->assertJsonCount(0, 'data');
        $this->getJson('/api/admin/assessments?result=approved')->assertJsonCount(1, 'data')->assertJsonPath('data.0.player.name', 'Harry Evans');

        $harry = Player::where('first_name', 'Harry')->sole();
        $offer = $this->getJson("/api/admin/players/{$harry->id}/journey")->assertOk()->assertJsonPath('data.assessment.files', [])->json('data.offer.id');
        $this->patchJson("/api/admin/players/{$harry->id}/offers/{$offer}", ['expires_on' => '2027-01-01'])->assertJsonValidationErrors('expires_on');
        $this->patchJson("/api/admin/players/{$harry->id}/offers/{$offer}", ['expires_on' => '2027-02-01'])->assertOk();
        $this->getJson('/api/admin/dashboard')->assertOk()->assertJsonPath('data.bookings.to_assess', 1)->assertJsonCount(1, 'data.today');
    }
}
