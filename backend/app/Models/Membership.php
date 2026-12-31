<?php

namespace App\Models;

use App\Enums\BillingType;
use App\Enums\Level;
use App\Enums\MembershipState;
use App\Models\Concerns\HasCode;
use App\Models\Concerns\Searchable;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** The permanent membership of a player. Change it only through App\Services\Memberships. */
#[Fillable(['player_id', 'membership_plan_id', 'plan_name', 'price_pence', 'billing_type', 'session_limit', 'level', 'next_plan_id', 'starts_on', 'ends_on', 'auto_renews', 'cancelled_at', 'last_day', 'lapsed_at', 'reminded_for', 'overdue_for', 'stripe_customer_id', 'stripe_subscription_id'])]
class Membership extends Model
{
    use HasCode, Searchable;

    protected $attributes = ['auto_renews' => false, 'level' => null, 'next_plan_id' => null, 'cancelled_at' => null, 'last_day' => null, 'lapsed_at' => null, 'reminded_for' => null, 'overdue_for' => null, 'stripe_customer_id' => null, 'stripe_subscription_id' => null];

    protected function casts(): array
    {
        return [
            'billing_type' => BillingType::class, 'auto_renews' => 'boolean', 'level' => Level::class, 'price_pence' => 'integer', 'session_limit' => 'integer',
            'starts_on' => 'date:Y-m-d', 'ends_on' => 'date:Y-m-d', 'last_day' => 'date:Y-m-d', 'reminded_for' => 'date:Y-m-d', 'overdue_for' => 'date:Y-m-d',
            'cancelled_at' => 'datetime', 'lapsed_at' => 'datetime',
        ];
    }

    public static function codePrefix(): string
    {
        return 'MEM';
    }

    public static function searchColumns(): array
    {
        return ['code', 'plan_name', 'player.code', 'player.first_name', 'player.last_name', 'player.guardian.user.first_name', 'player.guardian.user.last_name', 'player.guardian.user.email'];
    }

    /** Today at the club, as a plain date that compares with the dates of a membership. */
    public static function today(): CarbonImmutable
    {
        return CarbonImmutable::parse(now(config('club.timezone'))->toDateString());
    }

    /** A card is charged on the day after the end date, and the answer can take a day. */
    private const CARD_DAYS = 2;

    public function state(): MembershipState
    {
        $today = self::today();
        $late = $this->auto_renews ? $this->ends_on->copy()->addDays(self::CARD_DAYS) : $this->ends_on;
        $graceEnds = $this->ends_on->copy()->addDays(config('club.membership.grace_days'));

        return match (true) {
            $this->cancelled_at !== null && ($this->lapsed_at !== null || $today->gt($this->finalDay())) => MembershipState::Cancelled,
            $this->lapsed_at !== null || $today->gt($graceEnds) => MembershipState::Expired,
            $today->lt($this->starts_on) => MembershipState::Upcoming,
            $today->gt($late) => MembershipState::Overdue,
            ! $this->auto_renews && $this->cancelled_at === null && $today->addDays(config('club.membership.due_days'))->gte($this->ends_on) => MembershipState::Due,
            default => MembershipState::Active,
        };
    }

    /** The same rules for a list in the database. */
    public function scopeInState(Builder $query, MembershipState $state): void
    {
        $today = self::today();
        $day = fn (int $days = 0) => $today->addDays($days)->toDateString();
        $grace = $day(-config('club.membership.grace_days'));
        $over = fn (Builder $q) => $q->whereNotNull('cancelled_at')->where(fn ($q) => $q->whereNotNull('lapsed_at')->orWhereRaw('coalesce(last_day, ends_on) < ?', [$day()]));
        $running = fn (Builder $q) => $q->whereNull('lapsed_at')->whereDate('ends_on', '>=', $grace)->whereNot($over);
        $late = fn (Builder $q) => $q->where(fn ($q) => $q->where('auto_renews', false)->whereDate('ends_on', '<', $day()))->orWhere(fn ($q) => $q->where('auto_renews', true)->whereDate('ends_on', '<', $day(-self::CARD_DAYS)));
        $dueSoon = fn (Builder $q) => $q->where('auto_renews', false)->whereNull('cancelled_at')->whereDate('ends_on', '<=', $day(config('club.membership.due_days')));

        match ($state) {
            MembershipState::Cancelled => $query->where($over),
            MembershipState::Expired => $query->whereNot($over)->where(fn ($q) => $q->whereNotNull('lapsed_at')->orWhereDate('ends_on', '<', $grace)),
            MembershipState::Upcoming => $query->where($running)->whereDate('starts_on', '>', $day()),
            MembershipState::Overdue => $query->where($running)->whereDate('starts_on', '<=', $day())->where($late),
            MembershipState::Due => $query->where($running)->whereDate('starts_on', '<=', $day())->whereNot($late)->where($dueSoon),
            MembershipState::Active => $query->where($running)->whereDate('starts_on', '<=', $day())->whereNot($late)->whereNot($dueSoon),
        };
    }

    public function isRunning(): bool
    {
        return ! in_array($this->state(), [MembershipState::Expired, MembershipState::Cancelled], true);
    }

    /** The day after which a cancelled membership is over. */
    public function finalDay(): CarbonInterface
    {
        return $this->last_day ?? $this->ends_on;
    }

    /** Whether a session on this day belongs to the membership. A coming renewal is trusted, a cancelled one is not. */
    public function coversDay(CarbonInterface $day): bool
    {
        $date = $day->toDateString();

        return $this->isRunning() && $date >= $this->starts_on->toDateString() && ($this->cancelled_at === null || $date <= $this->finalDay()->toDateString());
    }

    /** Classes of a plan with a session limit that are already booked in the period of this day. */
    public function sessionsUsed(CarbonInterface $day): int
    {
        [$from, $to] = $this->periodOf($day);

        return Booking::where('player_id', $this->player_id)->live()
            ->whereHas('session', fn ($session) => $session->whereDate('held_on', '>=', $from->toDateString())->whereDate('held_on', '<=', $to->toDateString())->whereHas('programme', fn ($programme) => $programme->where('kind', 'class')))
            ->count();
    }

    public function hasSessionLeft(CarbonInterface $day): bool
    {
        return $this->session_limit === null || $this->sessionsUsed($day) < $this->session_limit;
    }

    /** @return array{0: CarbonImmutable, 1: CarbonImmutable} the paid period, or a coming one, that this day is in */
    public function periodOf(CarbonInterface $day): array
    {
        $plan = $this->loadMissing('plan')->plan;
        $next = CarbonImmutable::parse($this->starts_on->toDateString());

        do {
            $from = $next;
            $to = $plan->lastDayFrom($from);
            $next = $to->addDay();
        } while ($to->toDateString() < $day->toDateString());

        return [$from, $to];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(MembershipPlan::class, 'membership_plan_id');
    }

    public function nextPlan(): BelongsTo
    {
        return $this->belongsTo(MembershipPlan::class, 'next_plan_id');
    }
}
