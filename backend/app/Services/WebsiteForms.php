<?php

namespace App\Services;

use App\Enums\Gender;
use App\Enums\OrderStatus;
use App\Mail\SessionRequestMail;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Membership;
use App\Models\MembershipPlan;
use App\Models\Order;
use App\Models\Player;
use App\Models\SessionRequest;
use App\Models\Setting;
use App\Models\User;
use App\Rules\EmailAddress;
use App\Rules\PersonName;
use App\Rules\PhoneNumber;
use App\Support\ApiError;
use App\Support\Phone;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * The three forms: free session, membership and booking. They work the same on our own website,
 * inside other websites and through the API with a key. $source is the name of that other website.
 */
class WebsiteForms
{
    public function __construct(private Accounts $accounts, private Bookings $bookings, private Payments $payments, private Timetable $timetable) {}

    public function enquiry(array $input, ?string $source = null): SessionRequest
    {
        $data = $this->check($input, [
            'programme' => ['required', Rule::in(config('site.programmes'))],
            'first_name' => ['required', 'string', 'max:80', new PersonName],
            'last_name' => ['required', 'string', 'max:80', new PersonName],
            'email' => ['required', 'string', 'max:255', new EmailAddress],
            'phone' => ['required', 'string', new PhoneNumber(mobile: true)],
            'experience' => ['required', Rule::in(config('site.experience'))],
            'days' => ['required', 'array'],
            'days.*' => [Rule::in(config('site.days'))],
            'message' => ['nullable', 'string', 'max:1000'],
            'heard_from' => ['nullable', 'string', 'max:255'],
        ]);

        $entry = SessionRequest::create([...$data, 'phone' => Phone::normalise($data['phone']), 'days' => implode(', ', array_unique($data['days'])), 'source' => $source]);

        // The request is saved, so a mail problem must not show the visitor an error.
        defer(function () use ($entry) {
            rescue(fn () => Mail::to($entry->email)->send(new SessionRequestMail($entry, forClub: false)));
            if ($club = Setting::contact()['email']) {
                rescue(fn () => Mail::to($club)->send(new SessionRequestMail($entry, forClub: true)));
            }
        }, always: true);

        return $entry;
    }

    /** The order waits for its payment. Without online payments, the club arranges it. */
    public function order(MembershipPlan $plan, array $input, ?string $source = null): Order
    {
        $today = Membership::today();
        $data = $this->check($input, [
            'first_name' => ['required', 'string', 'max:80', new PersonName],
            'last_name' => ['required', 'string', 'max:80', new PersonName],
            'gender' => ['required', Rule::enum(Gender::class)],
            'date_of_birth' => ['required', 'date_format:Y-m-d', 'before:today', 'after:1900-01-01'],
            'school_year' => ['nullable', 'string', 'max:40'],
            'guardian_name' => [Rule::requiredIf(fn () => $this->isUnder18($input['date_of_birth'] ?? null)), 'nullable', 'string', 'max:120', new PersonName],
            'email' => ['required', 'string', 'max:255', new EmailAddress],
            'phone' => ['required', 'string', new PhoneNumber(mobile: true)],
            'home_phone' => ['nullable', 'string', new PhoneNumber],
            'emergency_name' => ['required', 'string', 'max:120', new PersonName],
            'emergency_phone' => ['required', 'string', new PhoneNumber],
            'medical' => ['required', 'string', 'max:1000'],
            'starts_on' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:'.$today->toDateString(), 'before_or_equal:'.$today->addMonths(2)->toDateString()],
            'photo_consent' => ['nullable', 'boolean'], 'marketing_consent' => ['nullable', 'boolean'], 'lta_registration' => ['nullable', 'boolean'],
            'terms' => ['accepted'],
        ]);
        unset($data['terms']);
        $this->refuseStaff($data['email'], 'email');

        return DB::transaction(function () use ($data, $plan, $source) {
            $order = Order::create([
                ...$data,
                'email' => mb_strtolower($data['email']),
                'phone' => Phone::normalise($data['phone']),
                'home_phone' => Phone::normalise($data['home_phone'] ?? null),
                'emergency_phone' => Phone::normalise($data['emergency_phone']),
                'photo_consent' => (bool) ($data['photo_consent'] ?? false),
                'marketing_consent' => (bool) ($data['marketing_consent'] ?? false),
                'lta_registration' => (bool) ($data['lta_registration'] ?? false),
                'token' => Str::random(40),
                'membership_plan_id' => $plan->id,
                'plan_name' => $plan->name,
                'price_pence' => $plan->price_pence,
                'billing_type' => $plan->billing_type,
                'status' => $this->payments->enabled() ? OrderStatus::Pending : OrderStatus::Requested,
                'terms_accepted_at' => now(),
                'source' => $source,
            ]);
            $payment = $this->payments->forOrder($order);

            if ($order->status === OrderStatus::Requested) {
                $payment->update(['is_request' => true]);
                $this->payments->announce($order);
            }

            return $order->setRelation('payment', $payment);
        });
    }

    /** Dates with a free place in the next three weeks. */
    public function openSessions(?string $kind = null): Collection
    {
        $this->timetable->keepFilled();

        return ClubSession::goingAhead()->upcoming()->whereColumn('seats_taken', '<', 'capacity')
            ->where('starts_at', '<', now(config('club.timezone'))->startOfDay()->addDays(config('club.booking.days_ahead'))->utc())
            ->whereHas('programme', fn ($programme) => $programme->where('is_active', true)->when($kind, fn ($query) => $query->where('kind', $kind)))
            ->with('programme.sport', 'location', 'coach.user')->withFreeCount()->orderBy('starts_at')->orderBy('id')->get()
            ->filter(fn (ClubSession $session) => now()->lte($session->starts_at->copy()->subHours($session->programme->booking_hours)))->values();
    }

    /** Someone who has no account yet. The account, the player and the booking are made together, or nothing is. */
    public function bookAsNew(ClubSession $session, array $input, ?string $source = null): Booking
    {
        $forChild = ($input['for'] ?? null) !== 'me';
        $data = $this->check($input, [
            'for' => ['required', 'in:child,me'],
            'first_name' => ['required', 'string', 'max:80', new PersonName],
            'last_name' => ['required', 'string', 'max:80', new PersonName],
            'email' => ['required', 'string', 'max:255', new EmailAddress],
            'phone' => ['required', 'string', new PhoneNumber(mobile: true)],
            'child_first_name' => [Rule::requiredIf($forChild), 'nullable', 'string', 'max:80', new PersonName],
            'child_last_name' => [Rule::requiredIf($forChild), 'nullable', 'string', 'max:80', new PersonName],
            'date_of_birth' => ['required', 'date_format:Y-m-d', 'before:today', 'after:1900-01-01'],
            'gender' => ['required', Rule::enum(Gender::class)],
            'emergency_name' => ['required', 'string', 'max:120', new PersonName],
            'emergency_phone' => ['required', 'string', new PhoneNumber],
            'experience' => ['nullable', 'string', 'max:500'],
            'terms' => ['accepted'],
        ]);
        if (! $forChild && $this->isUnder18($data['date_of_birth'])) {
            throw ValidationException::withMessages(['date_of_birth' => 'You need to be 18 to book for yourself. Please ask a parent to book.']);
        }
        $this->refuseStaff($data['email'], 'email');
        $mobile = Phone::normalise($data['phone']);
        $this->accounts->clearAbandonedSignUps(mb_strtolower($data['email']), $mobile);

        if ($known = $this->accounts->parentWith($data['email'], $mobile)) {
            throw ValidationException::withMessages([strcasecmp((string) $known->email, $data['email']) === 0 ? 'email' : 'phone' => 'There is an account with this already. Please choose "I have an account".']);
        }

        return $this->refusedAs('session', fn () => DB::transaction(function () use ($data, $forChild, $mobile, $session, $source) {
            $guardian = $this->accounts->familyOf(['first_name' => $data['first_name'], 'last_name' => $data['last_name'], 'email' => $data['email'], 'mobile' => $mobile], acceptedAt: now());
            $player = $this->accounts->playerOf($guardian, [
                'first_name' => $forChild ? $data['child_first_name'] : $data['first_name'], 'last_name' => $forChild ? $data['child_last_name'] : $data['last_name'],
                'date_of_birth' => $data['date_of_birth'], 'gender' => $data['gender'], 'experience' => $data['experience'] ?? null,
                'emergency_name' => $data['emergency_name'], 'emergency_phone' => Phone::normalise($data['emergency_phone']),
                'sport_id' => $session->programme->sport_id, 'location_id' => $session->location_id,
            ]);

            return $this->bookings->book($session, $player, source: $source ?? 'Website');
        }));
    }

    /** Someone who has shown a code. */
    public function bookAsMember(ClubSession $session, User $parent, mixed $playerId, ?string $source = null): Booking
    {
        $player = Player::of($parent)->with('guardian.user', 'membership.plan')->find((int) $playerId)
            ?? throw ValidationException::withMessages(['player_id' => 'Please choose who will play.']);

        return $this->refusedAs('player_id', fn () => $this->bookings->book($session, $player, source: $source ?? 'Website'));
    }

    /** A form shows the reason under a field, the app reads it from the answer. */
    private function refusedAs(string $field, callable $book): Booking
    {
        try {
            return $book();
        } catch (ApiError $e) {
            throw ValidationException::withMessages([$field => $e->text]);
        }
    }

    private function refuseStaff(string $email, string $field): void
    {
        if ($this->accounts->isStaff($email)) {
            throw ValidationException::withMessages([$field => 'This address belongs to an account of the club. Please use another email.']);
        }
    }

    private function check(array $input, array $rules): array
    {
        return Validator::make($input, $rules, [
            'days.required' => 'Please choose at least one day.',
            'guardian_name.required' => 'The player is under 18, so please give the name of a parent or guardian.',
            'medical.required' => 'If there are no medical conditions, please enter none.',
            'terms.accepted' => 'Please tick this box to continue.',
            'programme.required' => 'Please choose what you are interested in.',
            'gender.required' => 'Please choose one.',
            'for.required' => 'Please choose who will play.',
            'starts_on.*' => 'Please choose a day from today up to two months ahead.',
            'date_of_birth.*' => 'Enter a valid date in the past.',
        ], ['phone' => 'mobile phone', 'child_first_name' => 'first name', 'child_last_name' => 'last name', 'emergency_name' => 'emergency contact name', 'emergency_phone' => 'emergency contact phone'])->validate();
    }

    private function isUnder18(mixed $date): bool
    {
        $birth = is_string($date) ? rescue(fn () => Carbon::createFromFormat('Y-m-d', $date), report: false) : null;

        return $birth !== null && $birth->isAfter(now()->subYears(18));
    }
}
