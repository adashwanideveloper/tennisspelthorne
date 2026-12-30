<?php

namespace App\Services;

use App\Enums\Attendance;
use App\Enums\Stage;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Player;
use App\Models\Programme;
use App\Support\ApiError;
use App\Support\Money;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Every change to a booking goes through here, so the number of seats taken is always right.
 * A seat is claimed in one database step together with the check against the capacity, so two people can never get the last one.
 */
class Bookings
{
    public const PARENT = 'parent';

    public const CLUB = 'club';

    public function __construct(private Notices $notices) {}

    /** What a child already has in the diary, for problem(). */
    public function held(Player $player): Collection
    {
        return $player->bookings()->live()->whereHas('session', fn ($session) => $session->where('ends_at', '>', now()))->with('session.programme')->get();
    }

    /** Why this child cannot have any trial right now, or null. */
    public function trialProblem(Player $player): ?string
    {
        return match ($player->stage) {
            Stage::Registered => null,
            Stage::Provisional => "{$player->first_name} already has a trial. You can move or cancel it in My bookings.",
            Stage::Offered => "{$player->first_name}'s trial was approved. See the membership offer.",
            Stage::Closed => 'Please contact the club if you would like another trial.',
            Stage::Member => "{$player->first_name} is already a member. Please choose a class.",
        };
    }

    /**
     * Why this child cannot take a seat in this session, or null when it is fine.
     * The club may book outside the age group, after the deadline and for people who are not members yet.
     *
     * @param  Collection<int, Booking>  $held  see held()
     * @return array{state: string, message: string}|null
     */
    public function problem(ClubSession $session, Player $player, Collection $held, string $by = self::PARENT, ?Booking $moving = null): ?array
    {
        $programme = $session->programme;
        $name = $player->first_name;
        $no = fn (string $state, string $message) => ['state' => $state, 'message' => $message];

        if ($mine = $held->firstWhere('club_session_id', $session->id)) {
            return $no('booked', "{$name} is booked in this session. ID {$mine->code}.");
        }

        if ($session->cancelled_at) {
            return $no('cancelled', 'This session is not going ahead.');
        }

        if (! $player->is_active) {
            return $no('closed', "{$name}'s account is switched off. Please contact the club.");
        }

        if ($by === self::PARENT) {
            if ($session->starts_at->isPast() || ! $programme->is_active) {
                return $no('closed', 'This session can no longer be booked.');
            }

            if (now()->gt($session->starts_at->copy()->subHours($programme->booking_hours))) {
                return $no('closed', "Booking closes {$programme->booking_hours} hours before the start. Please contact the club.");
            }

            $age = $player->ageOn($session->localStart());
            if ($age < $programme->age_min || $age > $programme->age_max) {
                return $no('closed', "This session is for {$programme->ages()}.");
            }

            if ($programme->open_to === 'members' && $player->stage !== Stage::Member) {
                return $no('closed', 'This class is for active members.');
            }
        } elseif ($session->ends_at->isPast()) {
            return $no('closed', 'This session is over.');
        }

        if ($programme->isTrial() && ! $moving && $reason = $this->trialProblem($player)) {
            return $no('closed', $reason);
        }

        $clash = $held->first(fn (Booking $other) => $other->id !== $moving?->id && $other->session->starts_at->lt($session->ends_at) && $other->session->ends_at->gt($session->starts_at));
        if ($clash) {
            return $no('closed', "{$name} has {$clash->session->programme->name} at this time.");
        }

        return $session->seatsLeft() === 0 ? $no('full', 'This session is full.') : null;
    }

    /** @param int|null $price what the person was shown. The free places may have gone in the meantime. */
    public function book(ClubSession $session, Player $player, string $by = self::PARENT, ?int $price = null, bool $weekly = false, bool $notify = true): Booking
    {
        $this->refuse($this->problem($session, $player, $this->held($player), $by));

        $booking = DB::transaction(function () use ($session, $player, $by, $price, $weekly) {
            $this->claimSeat($session);

            if ($session->programme->isTrial()) {
                // Also in one step: a child has one trial at a time, even when two phones book at once.
                $free = Player::whereKey($player->id)->where('stage', Stage::Registered)->update(['stage' => Stage::Provisional]);
                $player->stage = Stage::Provisional;
                $player->syncOriginalAttribute('stage');
                if (! $free) {
                    $this->refuse(['state' => 'closed', 'message' => $this->trialProblem($player)]);
                }
            }

            // Again, now that no other booking can slip in between.
            Player::whereKey($player->id)->lockForUpdate()->value('id');
            $this->refuse($this->problem($session, $player, $this->held($player), $by, new Booking), except: 'full');

            $booking = new Booking(['club_session_id' => $session->id, 'player_id' => $player->id, 'is_weekly' => $weekly, 'price_pence' => $this->priceNow($session, $price)]);
            $booking->setRelation('session', $session)->setRelation('player', $player)->save();

            return $booking;
        });

        if ($notify) {
            $trial = $session->programme->isTrial();
            $this->notices->booking($booking, 'booking', $trial ? "Trial booked for {$player->first_name}" : "{$player->first_name} is booked", implode(' ', array_filter([
                ($trial ? "{$player->first_name}'s place is reserved for " : 'The place is reserved for ').$session->when().'.',
                $trial ? "{$player->first_name} is now a provisional member." : null,
                $booking->price_pence > 0 ? 'Please pay '.Money::show($booking->price_pence).' at the club.' : null,
            ])));
        }

        return $booking;
    }

    public function cancel(Booking $booking, string $by = self::PARENT, bool $notify = true, ?string $reason = null): void
    {
        if ($by === self::PARENT) {
            $this->refuseLateChange($booking);
        }

        if ($booking->assessment()->exists()) {
            $this->refuse(['state' => 'assessed', 'message' => 'This trial already has a result, so it cannot be cancelled.']);
        }

        DB::transaction(function () use ($booking, $by) {
            // Only the request that really switches it off gives the seat back.
            $changed = Booking::whereKey($booking->id)->live()->update(['is_live' => null, 'cancelled_at' => now(), 'cancelled_by' => $by, 'attendance' => null]);
            if (! $changed) {
                $this->refuse(['state' => 'cancelled', 'message' => 'This booking is already cancelled.']);
            }

            ClubSession::whereKey($booking->club_session_id)->where('seats_taken', '>', 0)->decrement('seats_taken');
            $this->syncStage($booking->player);
        });
        $booking->refresh();

        if ($notify) {
            $name = $booking->player->first_name;
            $this->notices->booking($booking, 'cancelled', "{$name}'s booking is cancelled", trim(($by === self::PARENT ? 'You have given the place back.' : 'The club has cancelled this booking.').' '.$reason).($booking->session->programme->isTrial() ? " You can book another trial for {$name} in the app." : ''));
        }
    }

    /** Another date for the same booking. It keeps its ID, and its price once paid. */
    public function move(Booking $booking, ClubSession $to, string $by = self::PARENT, ?int $price = null): void
    {
        if ($by === self::PARENT) {
            $this->refuseLateChange($booking);
        } elseif (! $booking->is_live || $booking->attendance) {
            $this->refuse(['state' => 'closed', 'message' => 'This booking can no longer be moved.']);
        }

        if ($to->programme->kind !== $booking->session->programme->kind) {
            $this->refuse(['state' => 'closed', 'message' => 'A trial can only move to another trial, and a class to another class.']);
        }

        $this->refuse($this->problem($to, $booking->player, $this->held($booking->player), $by, $booking));

        DB::transaction(function () use ($booking, $to, $price) {
            $from = $booking->club_session_id;
            $this->claimSeat($to);
            $newPrice = $booking->paid_at ? $booking->price_pence : $this->priceNow($to, $price);

            $changed = Booking::whereKey($booking->id)->live()->where('club_session_id', $from)
                ->update(['club_session_id' => $to->id, 'price_pence' => $newPrice, 'reminded_at' => null, 'is_weekly' => false]);
            if (! $changed) {
                $this->refuse(['state' => 'closed', 'message' => 'This booking has just changed. Please open it again.']);
            }

            ClubSession::whereKey($from)->where('seats_taken', '>', 0)->decrement('seats_taken');
        });

        $booking->refresh()->setRelation('session', $to);
        $this->notices->booking($booking, 'booking', "New time for {$booking->player->first_name}", 'The booking has moved to '.$to->when().'.'.($booking->owesPayment() ? ' Please pay '.Money::show($booking->price_pence).' at the club.' : ''));
    }

    /** Attendance from the day of the session on. "Cancelled" gives the seat back. */
    public function mark(Booking $booking, ?Attendance $attendance): void
    {
        if (! $booking->is_live) {
            $this->refuse(['state' => 'cancelled', 'message' => 'This booking is cancelled.']);
        }

        if ($attendance === Attendance::Cancelled) {
            $this->cancel($booking, self::CLUB);

            return;
        }

        if (! $booking->session->isTodayOrPast()) {
            $this->refuse(['state' => 'early', 'message' => 'Attendance can be marked from the day of the session.']);
        }

        if ($booking->assessment()->exists() && $attendance !== Attendance::Present) {
            $this->refuse(['state' => 'assessed', 'message' => 'This trial already has a result, so the player was present.']);
        }

        DB::transaction(function () use ($booking, $attendance) {
            $booking->update(['attendance' => $attendance, 'attendance_at' => $attendance ? now() : null]);

            if ($booking->session->programme->isTrial()) {
                $this->syncStage($booking->player);
            }
        });
    }

    /** Puts a child in a weekly class: a seat on every date that is already in the calendar. New dates follow by themselves. */
    public function enrol(Programme $programme, Player $player): int
    {
        if ($programme->isTrial() || ! $programme->weekly) {
            $this->refuse(['state' => 'closed', 'message' => 'Players can only join a weekly class.']);
        }

        $programme->players()->syncWithoutDetaching([$player->id]);
        $sessions = $programme->sessions()->goingAhead()->upcoming()->with('programme')->orderBy('starts_at')->get();
        $booked = $sessions->filter(fn (ClubSession $session) => $this->bookWeekly($session, $player))->count();

        $this->notices->send($this->notices->parentOf($player), 'booking', "{$player->first_name} joins {$programme->name}", "{$programme->days()} from {$programme->times()}, {$programme->location->name}. You see every date in My bookings.", '/bookings');

        return $booked;
    }

    public function leave(Programme $programme, Player $player): void
    {
        $programme->players()->detach($player->id);
        $player->bookings()->live()->where('is_weekly', true)->whereNull('attendance')
            ->whereHas('session', fn ($session) => $session->upcoming()->where('programme_id', $programme->id))
            ->with('session.programme', 'player')->get()
            ->each(fn (Booking $booking) => $this->cancel($booking, self::CLUB, notify: false));

        $this->notices->send($this->notices->parentOf($player), 'cancelled', "{$player->first_name} has left {$programme->name}", 'The club has taken the coming dates out of your bookings.', '/bookings');
    }

    /** Whether the seat could be booked. A full date or a clash only skips that date. */
    public function bookWeekly(ClubSession $session, Player $player): bool
    {
        try {
            $this->book($session, $player, self::CLUB, weekly: true, notify: false);

            return true;
        } catch (ApiError) {
            return false;
        }
    }

    /** Gives back all future seats, for a player who is switched off. */
    public function releaseAll(Player $player): void
    {
        $player->bookings()->live()->whereNull('attendance')->whereHas('session', fn ($session) => $session->upcoming())
            ->with('session.programme', 'player')->get()
            ->each(fn (Booking $booking) => $this->cancel($booking, self::CLUB, notify: false));
    }

    /** Whether a child who has no result yet is waiting for or doing a trial. */
    public function syncStage(Player $player): void
    {
        if (! in_array($player->fresh()->stage, [Stage::Registered, Stage::Provisional], true)) {
            return;
        }

        $onTrial = $player->bookings()->live()->where(fn ($query) => $query->whereNull('attendance')->orWhere('attendance', Attendance::Present))
            ->whereDoesntHave('assessment')
            ->whereHas('session.programme', fn ($programme) => $programme->where('kind', 'trial'))->exists();

        $player->refresh()->update(['stage' => $onTrial ? Stage::Provisional : Stage::Registered]);
    }

    private function claimSeat(ClubSession $session): void
    {
        $claimed = ClubSession::whereKey($session->id)->whereNull('cancelled_at')->whereColumn('seats_taken', '<', 'capacity')->increment('seats_taken');

        if (! $claimed) {
            $this->refuse(['state' => 'full', 'message' => 'Someone has just taken the last place. Please choose another session.']);
        }

        $session->seats_taken++;
        $session->syncOriginalAttribute('seats_taken');
    }

    private function priceNow(ClubSession $session, ?int $shown): int
    {
        $programme = $session->programme;
        $freeTaken = $session->bookings()->live()->where('price_pence', 0)->count();
        $price = $programme->free_places !== null && $freeTaken >= $programme->free_places ? $programme->price_pence : 0;

        if ($shown !== null && $price > $shown) {
            throw new ApiError('price_changed', 'The last free place has just gone. This session now costs '.Money::show($price).'.', 409);
        }

        return $price;
    }

    private function refuseLateChange(Booking $booking): void
    {
        if (! $booking->is_live) {
            $this->refuse(['state' => 'cancelled', 'message' => 'This booking is already cancelled.']);
        }

        if (! $booking->canChange()) {
            $this->refuse(['state' => 'too_late', 'message' => "Changes are possible until {$booking->session->programme->cancel_hours} hours before the start. Please contact the club."]);
        }
    }

    /** @param array{state: string, message: string}|null $problem */
    private function refuse(?array $problem, ?string $except = null): void
    {
        if ($problem && $problem['state'] !== $except) {
            throw new ApiError($problem['state'], $problem['message'], 409);
        }
    }
}
