<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Player;
use App\Models\Programme;
use App\Support\ApiError;
use Carbon\CarbonImmutable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Turns classes and trials into dates in the calendar, and keeps those dates right when the club changes something. */
class Timetable
{
    public function __construct(private Bookings $bookings, private Notices $notices) {}

    /** Weekly classes get new dates every day, also on a server without a scheduler: the first visitor of the day makes them. */
    public function keepFilled(): void
    {
        if (Cache::add('timetable:'.$this->today()->toDateString(), true, now()->addDay())) {
            Programme::where('is_active', true)->where('weekly', true)->get()->each($this->fill(...));
        }
    }

    /** Adds the dates that are missing. Dates that exist, also cancelled ones, stay as they are. */
    public function fill(Programme $programme): void
    {
        if (! $programme->is_active) {
            return;
        }

        $players = null;

        foreach ($this->dates($programme) as $date) {
            $session = ClubSession::createOrFirst(['programme_id' => $programme->id, 'held_on' => $date->toDateString()], [
                ...$this->when($programme, $date), ...$programme->only('location_id', 'coach_id', 'capacity'),
            ]);

            if ($session->wasRecentlyCreated && $programme->weekly) {
                $players ??= $programme->players()->with('membership.plan')->where('players.is_active', true)->whereHas('guardian.user', fn ($user) => $user->where('is_active', true))->orderBy('enrolments.id')->get();
                $session->setRelation('programme', $programme);
                $players->each(fn (Player $player) => $this->bookings->bookWeekly($session, $player));
            }
        }
    }

    /** @return list<CarbonImmutable> */
    private function dates(Programme $programme): array
    {
        $first = CarbonImmutable::parse($programme->starts_on->toDateString());
        $today = $this->today();

        if (! $programme->weekly) {
            return $first->lt($today) ? [] : [$first];
        }

        $last = $today->addWeeks(config('club.booking.weeks_made'));
        if ($programme->ends_on && $last->gt($programme->ends_on)) {
            $last = CarbonImmutable::parse($programme->ends_on->toDateString());
        }

        $dates = [];
        for ($date = $first; $date->lte($last); $date = $date->addWeek()) {
            if ($date->gte($today)) {
                $dates[] = $date;
            }
        }

        return $dates;
    }

    public function create(array $data): Programme
    {
        return DB::transaction(function () use ($data) {
            $programme = Programme::create($data);
            $this->fill($programme);

            return $programme;
        });
    }

    /** Coming dates follow the change. Booked families hear about a new time, place or coach. */
    public function update(Programme $programme, array $data): void
    {
        $programme->fill($data);
        $changed = array_keys($programme->getDirty());
        $coming = $programme->sessions()->goingAhead()->upcoming()->get();
        $hasBookings = $coming->contains(fn (ClubSession $session) => $session->seats_taken > 0) || $programme->players()->exists();
        $newDays = array_intersect(['kind', 'weekly', 'starts_on'], $changed) !== [];

        if ($newDays && $hasBookings) {
            throw ValidationException::withMessages(['starts_on' => 'Players are booked, so the type and the day cannot change. Cancel the dates first, or add a new class.']);
        }

        if (in_array('capacity', $changed, true) && ($most = $coming->max('seats_taken')) > $programme->capacity) {
            throw ValidationException::withMessages(['capacity' => "One date already has {$most} players booked."]);
        }

        $dropped = $programme->ends_on ? $coming->filter(fn (ClubSession $session) => $session->held_on->gt($programme->ends_on)) : collect();
        if ($dropped->contains(fn (ClubSession $session) => $session->seats_taken > 0)) {
            throw ValidationException::withMessages(['ends_on' => 'Players are booked after this date. Cancel those dates in the calendar first.']);
        }

        DB::transaction(function () use ($programme, $changed, $coming, $dropped, $newDays) {
            $programme->save();
            ($newDays ? $coming : $dropped)->each->delete();

            if (! $newDays) {
                $coming->diff($dropped)->each(function (ClubSession $session) use ($programme, $changed) {
                    $session->update([
                        ...(array_intersect(['start_time', 'duration_minutes'], $changed) ? $this->when($programme, CarbonImmutable::parse($session->held_on->toDateString())) : []),
                        ...$programme->only(array_intersect(['location_id', 'coach_id', 'capacity'], $changed)),
                    ]);
                });
            }

            $programme->unsetRelations();
            $this->fill($programme);
        });

        if (array_intersect(['start_time', 'duration_minutes', 'location_id', 'coach_id'], $changed)) {
            $this->tellBooked($programme);
        }
    }

    /** One date of a class gets another coach or number of places. */
    public function updateSession(ClubSession $session, array $data): void
    {
        if ($data['capacity'] < $session->seats_taken) {
            throw ValidationException::withMessages(['capacity' => "{$session->seats_taken} players are booked."]);
        }

        $session->update($data);
    }

    /** The families hear about it and get their place back for another date. */
    public function cancelSession(ClubSession $session, ?string $reason): void
    {
        if ($session->cancelled_at || $session->starts_at->isPast()) {
            throw new ApiError('closed', 'Only a coming date can be cancelled.', 409);
        }

        DB::transaction(function () use ($session, $reason) {
            $session->update(['cancelled_at' => now(), 'cancel_reason' => $reason]);
            $session->bookings()->live()->with('session.programme', 'player.guardian.user')->get()
                ->each(fn (Booking $booking) => $this->bookings->cancel($booking, Bookings::CLUB, reason: $reason));
        });
    }

    private function tellBooked(Programme $programme): void
    {
        $programme->load('location', 'coach.user');
        $text = ($programme->weekly ? $programme->days() : 'On '.$programme->days()).", {$programme->times()}, {$programme->location->name}".($programme->coach ? ", with {$programme->coach->user->name}" : '').'.';

        Player::whereHas('bookings', fn ($booking) => $booking->live()->whereHas('session', fn ($session) => $session->upcoming()->where('programme_id', $programme->id)))
            ->with('guardian.user')->get()
            ->each(fn (Player $player) => $this->notices->send($player->guardian->user, 'changed', "{$programme->name} has changed", "For {$player->first_name}, it is now: {$text}", '/bookings'));
    }

    /** @return array{starts_at: Carbon, ends_at: Carbon} */
    private function when(Programme $programme, CarbonImmutable $date): array
    {
        $start = Carbon::parse($date->toDateString().' '.$programme->start_time, config('club.timezone'))->utc();

        return ['starts_at' => $start, 'ends_at' => $start->copy()->addMinutes((int) $programme->duration_minutes)];
    }

    private function today(): CarbonImmutable
    {
        // Without a time zone, so it can be compared with plain dates.
        return CarbonImmutable::parse(now(config('club.timezone'))->toDateString());
    }
}
