<?php

namespace Database\Seeders;

use App\Enums\Attendance;
use App\Enums\PaymentMethod;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Coach;
use App\Models\Location;
use App\Models\MembershipPlan;
use App\Models\Player;
use App\Models\Programme;
use App\Models\Sport;
use App\Services\Assessments;
use App\Services\Bookings;
use App\Services\Memberships;
use App\Services\Notices;
use App\Services\Payments;
use App\Services\Timetable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

/**
 * Classes, trials and bookings of the demo people. It plays the last two weeks again through the real services,
 * so every booking, notice and result is one the app could have made itself.
 */
class BookingSeeder extends Seeder
{
    /** [kind, name, sport, location, coach, level, ages, day of the week, time, minutes, places, open to, description] */
    private const PROGRAMMES = [
        ['class', 'Mini Tennis Reds', 1, 0, 2, 'beginner', [4, 7], 6, '09:30', 45, 10, 'members', 'Games with soft balls and small nets.'],
        ['class', 'Junior Beginners', 0, 0, 0, 'beginner', [7, 12], 1, '16:30', 60, 12, 'members', 'The first strokes, in small groups.'],
        ['class', 'Junior Improvers', 0, 1, 1, 'improver', [8, 14], 3, '17:00', 60, 12, 'members', 'Longer rallies, serving and the first matches.'],
        ['class', 'Junior Performance', 0, 0, 1, 'advanced', [10, 17], 4, '18:00', 90, 8, 'members', 'For players who compete.'],
        ['class', 'Adult Tennis', 0, 0, 3, 'intermediate', [18, 99], 2, '19:00', 60, 16, 'members', 'Coaching and friendly matches after work.'],
        ['class', 'Pickleball Social', 2, 1, 3, 'beginner', [16, 99], 5, '18:30', 90, 16, 'all', 'Easy to learn. Paddles and balls are there for you.'],
        ['trial', 'Tots Trial', 1, 0, 2, 'beginner', [3, 6], 6, '11:00', 45, 8, 'all', 'A playful first session. A parent stays with the child.'],
        ['trial', 'Junior Trial', 0, 0, 0, 'beginner', [7, 13], 7, '10:00', 60, 10, 'all', 'Meet the coach and try tennis. We have rackets for everyone.'],
        ['trial', 'Junior Trial Staines', 0, 1, 1, 'beginner', [7, 13], 3, '16:00', 60, 10, 'all', 'Meet the coach and try tennis. We have rackets for everyone.'],
        ['trial', 'Teen Trial', 0, 0, 1, 'beginner', [12, 17], 4, '17:00', 60, 8, 'all', 'For teenagers who are new or coming back.'],
        ['trial', 'Adult Trial', 0, 0, 3, 'beginner', [18, 99], 2, '18:00', 60, 12, 'all', 'For complete beginners and people coming back to tennis.'],
    ];

    public function run(Timetable $timetable, Bookings $bookings, Assessments $assessments, Notices $notices, Payments $payments, Memberships $memberships): void
    {
        $notices->emails = false;
        $now = Carbon::now();
        $clock = Carbon::getTestNow();

        try {
            // [player, days ago, plan, how it was paid]. One is active, one is due soon, one is late and one has expired.
            foreach ([['Jan', 38, 'Court Membership', PaymentMethod::Cash], ['Dana', 33, 'Adult Plan', PaymentMethod::Online], ['Lily', 28, 'Junior Tots Plan', PaymentMethod::BankTransfer], ['Jack', 16, 'Junior Tots Plan', PaymentMethod::Online], ['Ella', 16, 'Junior Performance Plan', PaymentMethod::Online]] as [$name, $daysAgo, $plan, $method]) {
                Carbon::setTestNow($now->copy()->subDays($daysAgo)->setTime(10, 0));
                $this->pay($payments, $name, $plan, $method);
            }

            Carbon::setTestNow($now->copy()->subDays(15)->setTime(9, 0));
            $this->programmes($timetable);
            foreach (['Ella' => 'Junior Performance', 'Jack' => 'Junior Beginners', 'Lily' => 'Junior Beginners', 'Dana' => 'Adult Tennis'] as $name => $class) {
                $bookings->enrol($this->programme($class), $this->player($name));
            }
            $trials = [];
            foreach (['Harry' => 'Junior Trial Staines', 'Poppy' => 'Tots Trial', 'Theo' => 'Junior Trial', 'Hanna' => 'Junior Trial'] as $name => $trial) {
                $trials[$name] = $bookings->book($this->next($trial), $this->player($name));
            }

            // After the last of these trials.
            Carbon::setTestNow($now->copy()->subDays(6)->setTime(12, 0));
            foreach ($trials as $name => $booking) {
                $bookings->mark($booking->load('session.programme', 'player'), $name === 'Theo' ? Attendance::Absent : Attendance::Present);
            }
            $marks = fn (int ...$points) => array_combine(['fitness', 'skill', 'coordination', 'stamina', 'discipline', 'learning'], $points);
            $assessments->save($trials['Harry']->load('player', 'assessment'), null, [...$marks(4, 3, 4, 4, 5, 5), 'approved' => true, 'level' => 'improver', 'remarks' => 'Harry listens well and already keeps a rally going. A strong forehand. We will work on the serve and on moving back to the middle.']);
            $assessments->save($trials['Poppy']->load('player', 'assessment'), null, [...$marks(3, 2, 2, 2, 2, 3), 'approved' => false, 'level' => null, 'remarks' => 'Poppy had fun with the ball games, but an hour with a group is still long for her. We would love to see her again in six months.']);
            $this->player('Harry')->assessments()->sole()->offer->update(['expires_on' => $now->copy()->addDays(90)->toDateString()]);

            Carbon::setTestNow($now);
            Programme::all()->each($timetable->fill(...));
            // The last class stays open, so a coach has something to finish.
            Booking::where('is_weekly', true)->whereHas('session', fn ($session) => $session->whereBetween('starts_at', [$now->copy()->subDays(15), $now->copy()->subDays(7)]))
                ->with('session.programme', 'player')->get()->each(fn (Booking $booking) => $bookings->mark($booking, Attendance::Present));

            // The five free places of the next junior trial are gone, so the sixth child pays.
            $next = $this->next('Junior Trial', $now->copy()->addDay());
            foreach (['Noah', 'Ava', 'Isla', 'Zara', 'Anaya', 'Rohan'] as $name) {
                $bookings->book($next->fresh('programme'), $this->player($name));
            }

            $this->pay($payments, 'Mia', 'Junior Tots Plan', PaymentMethod::Online, 'Junior Beginners');
            $memberships->daily();
            // A card that did not work, for the list of payments.
            $payments->fail($payments->forPlan($this->player('Dana'), MembershipPlan::firstWhere('name', 'Adult Plan')));
        } finally {
            Carbon::setTestNow($clock);
            $notices->emails = true;
        }
    }

    private function pay(Payments $payments, string $player, string $plan, PaymentMethod $method, ?string $class = null): void
    {
        $payment = $payments->forPlan($this->player($player), MembershipPlan::where('name', $plan)->sole(), $class ? $this->programme($class) : null);
        $payments->settle($payment, $method, match ($method) {
            PaymentMethod::Online => 'DEMO-'.str_pad((string) (48120 + $payment->id * 37), 8, '0', STR_PAD_LEFT), PaymentMethod::BankTransfer => "SCT {$player}", default => null,
        });
    }

    private function programmes(Timetable $timetable): void
    {
        $sports = Sport::orderBy('id')->pluck('id');
        $locations = Location::orderBy('id')->pluck('id');
        $coaches = Coach::orderBy('id')->pluck('id');

        foreach (self::PROGRAMMES as [$kind, $name, $sport, $location, $coach, $level, $ages, $day, $time, $minutes, $places, $openTo, $description]) {
            $first = now(config('club.timezone'));
            while ($first->dayOfWeekIso !== $day) {
                $first->addDay();
            }

            $timetable->create([
                'kind' => $kind, 'name' => $name, 'description' => $description, 'sport_id' => $sports[$sport], 'location_id' => $locations[$location], 'coach_id' => $coaches[$coach],
                'level' => $level, 'age_min' => $ages[0], 'age_max' => $ages[1], 'capacity' => $places, 'weekly' => true, 'starts_on' => $first->toDateString(), 'start_time' => $time,
                'duration_minutes' => $minutes, 'open_to' => $openTo, 'free_places' => $kind === 'trial' ? 5 : null, 'price_pence' => match (true) {
                    $kind === 'trial' => 1000, $openTo === 'all' => 800, default => 0
                },
            ]);
        }
    }

    private function next(string $programme, ?Carbon $after = null): ClubSession
    {
        return ClubSession::with('programme')->where('programme_id', $this->programme($programme)->id)->where('starts_at', '>', $after ?? now()->addHours(3))->orderBy('starts_at')->firstOrFail();
    }

    private function programme(string $name): Programme
    {
        return Programme::with('location')->where('name', $name)->sole();
    }

    private function player(string $name): Player
    {
        return Player::where('first_name', $name)->sole();
    }
}
