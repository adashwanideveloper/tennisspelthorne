<?php

namespace App\Services;

use App\Enums\Attendance;
use App\Enums\MembershipState;
use App\Enums\PaymentStatus;
use App\Enums\Stage;
use App\Models\Assessment;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Guardian;
use App\Models\Membership;
use App\Models\Payment;
use App\Models\Player;
use App\Models\SessionRequest;
use Carbon\CarbonImmutable;

/** The numbers of a day, week, month or year, next to the ones before it. */
class Reports
{
    /** How many periods the charts show. */
    private const SPAN = ['day' => 14, 'week' => 12, 'month' => 12, 'year' => 5];

    public function of(string $unit, CarbonImmutable $day): array
    {
        $from = $day->startOf($unit);
        $periods = array_map(fn (int $back) => $from->sub($unit, $back)->startOf($unit), range(self::SPAN[$unit] - 1, 0));

        return [
            'unit' => $unit, 'from' => $from->toDateString(), 'to' => $from->endOf($unit)->toDateString(), 'label' => $this->label($unit, $from),
            'previous' => $from->sub($unit, 1)->toDateString(), 'next' => $from->add($unit, 1)->lte(Membership::today()) ? $from->add($unit, 1)->toDateString() : null,
            'now' => $this->now(), 'figures' => $this->figures($unit, $from), 'before' => $this->figures($unit, $from->sub($unit, 1)),
            'chart' => array_map(fn (CarbonImmutable $start) => ['label' => $this->short($unit, $start), 'name' => $this->label($unit, $start), 'date' => $start->toDateString(), ...$this->chartFigures($unit, $start)], $periods),
        ];
    }

    /** How the club stands today, whatever period is chosen. */
    private function now(): array
    {
        $states = [];
        foreach (MembershipState::cases() as $state) {
            $states[$state->value] = Membership::inState($state)->count();
        }

        return [
            'members' => $states[MembershipState::Active->value] + $states[MembershipState::Due->value] + $states[MembershipState::Overdue->value] + $states[MembershipState::Upcoming->value],
            'states' => array_map(fn (MembershipState $state) => ['state' => $state, 'label' => $state->label(), 'count' => $states[$state->value]], MembershipState::cases()),
            'provisional' => Player::where('is_active', true)->where('stage', Stage::Provisional)->count(),
            'renewing' => Membership::whereNull('lapsed_at')->whereNull('cancelled_at')->where('auto_renews', true)->count(),
            'expiring' => Membership::whereNull('lapsed_at')->whereNull('cancelled_at')->where('auto_renews', false)->whereDate('ends_on', '>=', Membership::today()->toDateString())->whereDate('ends_on', '<=', Membership::today()->addDays(30)->toDateString())->count(),
            'pending_pence' => (int) Payment::where('status', PaymentStatus::Pending)->sum('amount_pence'),
        ];
    }

    private function figures(string $unit, CarbonImmutable $from): array
    {
        $in = $this->moments($unit, $from);
        $held = [$from->toDateString(), $from->endOf($unit)->toDateString()];
        // Written as a time, because that is how the plain dates are kept in SQLite.
        $sessions = fn () => ClubSession::goingAhead()->whereDate('held_on', '>=', $held[0])->whereDate('held_on', '<=', $held[1]);
        $bookings = fn (?string $kind = null) => Booking::live()->whereHas('session', fn ($session) => $session->goingAhead()->whereDate('held_on', '>=', $held[0])->whereDate('held_on', '<=', $held[1])
            ->when($kind, fn ($query) => $query->whereHas('programme', fn ($programme) => $programme->where('kind', $kind))));
        $payments = fn (PaymentStatus $status, string $date = 'created_at') => Payment::where('status', $status)->where($date, '>=', $in[0])->where($date, '<', $in[1]);
        $present = $bookings()->where('attendance', Attendance::Present)->count();
        $absent = $bookings()->where('attendance', Attendance::Absent)->count();
        $capacity = (int) $sessions()->sum('capacity');
        $enquiries = SessionRequest::where('created_at', '>=', $in[0])->where('created_at', '<', $in[1])->toBase()->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        return [
            'parents' => Guardian::where('created_at', '>=', $in[0])->where('created_at', '<', $in[1])->count(),
            'players' => Player::where('created_at', '>=', $in[0])->where('created_at', '<', $in[1])->count(),
            'trials' => [
                'booked' => $bookings('trial')->count(), 'attended' => $bookings('trial')->where('attendance', Attendance::Present)->count(),
                'approved' => $bookings('trial')->whereHas('assessment', fn ($assessment) => $assessment->where('approved', true))->count(),
                // Children of these trials who have a membership today.
                'converted' => $bookings('trial')->whereHas('assessment', fn ($assessment) => $assessment->where('approved', true))->whereHas('player.membership')->count(),
            ],
            'classes' => $sessions()->whereHas('programme', fn ($programme) => $programme->where('kind', 'class'))->count(),
            'bookings' => $bookings()->count(),
            'attendance' => $present + $absent > 0 ? (int) round($present / ($present + $absent) * 100) : null,
            'capacity_used' => $capacity > 0 ? (int) round((int) $sessions()->sum('seats_taken') / $capacity * 100) : null,
            'new_members' => Membership::where('created_at', '>=', $in[0])->where('created_at', '<', $in[1])->count(),
            'payments' => [
                'received_pence' => (int) $payments(PaymentStatus::Paid, 'paid_at')->sum('amount_pence'), 'received' => $payments(PaymentStatus::Paid, 'paid_at')->count(),
                'failed' => $payments(PaymentStatus::Failed)->count(), 'pending' => $payments(PaymentStatus::Pending)->count(), 'refunded' => $payments(PaymentStatus::Refunded, 'refunded_at')->count(),
            ],
            'results' => ['approved' => Assessment::where('approved', true)->where('created_at', '>=', $in[0])->where('created_at', '<', $in[1])->count(), 'not_approved' => Assessment::where('approved', false)->where('created_at', '>=', $in[0])->where('created_at', '<', $in[1])->count()],
            'enquiries' => collect(SessionRequest::STATUSES)->mapWithKeys(fn (string $status) => [$status => (int) ($enquiries[$status] ?? 0)]),
        ];
    }

    private function chartFigures(string $unit, CarbonImmutable $from): array
    {
        [$start, $end] = $this->moments($unit, $from);

        return [
            'received_pence' => (int) Payment::where('status', PaymentStatus::Paid)->where('paid_at', '>=', $start)->where('paid_at', '<', $end)->sum('amount_pence'),
            'bookings' => Booking::live()->whereHas('session', fn ($session) => $session->goingAhead()->whereDate('held_on', '>=', $from->toDateString())->whereDate('held_on', '<=', $from->endOf($unit)->toDateString()))->count(),
            'players' => Player::where('created_at', '>=', $start)->where('created_at', '<', $end)->count(),
        ];
    }

    /** @return array{0: CarbonImmutable, 1: CarbonImmutable} the period at the club, in the time of the database */
    private function moments(string $unit, CarbonImmutable $from): array
    {
        $local = fn (CarbonImmutable $day) => CarbonImmutable::parse($day->toDateString(), config('club.timezone'))->utc();

        return [$local($from), $local($from->add($unit, 1)->startOf($unit))];
    }

    private function label(string $unit, CarbonImmutable $from): string
    {
        return match ($unit) {
            'day' => $from->format('l j F Y'), 'week' => $from->format('j F').' to '.$from->endOfWeek()->format('j F Y'), 'month' => $from->format('F Y'), 'year' => $from->format('Y'),
        };
    }

    private function short(string $unit, CarbonImmutable $from): string
    {
        return match ($unit) {
            'day', 'week' => $from->format('j M'), 'month' => $from->format('M'), 'year' => $from->format('Y'),
        };
    }
}
