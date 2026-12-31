<?php

namespace App\Http\Controllers\Site;

use App\Enums\CodePurpose;
use App\Enums\Role;
use App\Http\Middleware\EnsureFormKey;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Player;
use App\Services\Bookings;
use App\Services\MemberCodes;
use App\Services\Payments;
use App\Services\WebsiteForms;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

/**
 * The booking form, on our own website and inside others. Browsers block cookies in there,
 * so a page with mistakes is shown again at once instead of being remembered in the session.
 */
class BookController
{
    public function __construct(private WebsiteForms $forms, private MemberCodes $codes) {}

    /** Step 1: what and when. */
    public function index(Request $request): View
    {
        $kind = $request->query('kind') === 'class' ? 'class' : 'trial';
        $sessions = $this->forms->openSessions($kind);
        $days = $sessions->groupBy(fn (ClubSession $session) => $session->held_on->format('Y-m-d'));
        $day = is_string($request->query('day')) && $days->has($request->query('day')) ? $request->query('day') : $days->keys()->first();

        return view('site.book', ['kind' => $kind, 'days' => $days, 'day' => $day]);
    }

    /** Step 2: who. */
    public function show(Request $request, ClubSession $session): View
    {
        return $this->page($request, $session, ['as' => $session->programme->open_to === 'members' || $request->query('as') === 'member' ? 'member' : 'new']);
    }

    public function store(Request $request, ClubSession $session): View|RedirectResponse
    {
        $source = EnsureFormKey::source($request);
        $step = $request->input('step');
        $page = ['as' => $step === 'new' ? 'new' : 'member'];

        try {
            if ($step === 'new') {
                return $this->booked($this->forms->bookAsNew($session, $request->all(), $source));
            }

            if ($step === 'code') {
                $request->validate(['login' => ['required', 'string', 'max:255']], ['login.required' => 'Please enter your email or mobile.']);
                $page['sent'] = $this->codes->send($request->input('login'), CodePurpose::Booking, [Role::Parent])['message'];

                return $this->page($request, $session, $page);
            }

            if ($step === 'verify') {
                $page['sent'] = 'Enter the code we have sent you.';
                $request->validate(['login' => ['required', 'string', 'max:255'], 'code' => ['required', 'digits:6']], ['code.*' => 'Enter the six numbers of the code.']);
                $parent = $this->codes->redeem($request->input('login'), $request->input('code'), CodePurpose::Booking, [Role::Parent]);
                if (! $parent) {
                    throw ValidationException::withMessages(['code' => 'That code is not right or has expired. Check the latest message or ask for a new code.']);
                }

                return $this->page($request, $session, [...$page, 'pass' => $this->codes->pass($parent)]);
            }

            $parent = $this->codes->holder($request->input('pass'));
            if (! $parent) {
                throw ValidationException::withMessages(['login' => 'That took a while, so please ask for a new code.']);
            }
            $page['pass'] = $request->input('pass');

            return $this->booked($this->forms->bookAsMember($session, $parent, $request->input('player_id'), $source));
        } catch (ValidationException $e) {
            $request->flash();

            return $this->page($request, $session->refresh(), $page)->withErrors($e->errors());
        }
    }

    /** The confirmation, with the payment if there is one. */
    public function done(Booking $booking, Payments $payments): View
    {
        $booking->load('session.programme', 'session.location', 'session.coach.user', 'player.guardian.user');
        $payment = $booking->owesPayment() && $payments->enabled() ? $payments->forBooking($booking) : null;

        return view('site.booked', ['booking' => $booking, 'payment' => $payment]);
    }

    private function booked(Booking $booking): RedirectResponse
    {
        $name = app()->bound('form.key') ? 'embed.booked' : 'site.booked';

        return redirect()->to(URL::temporarySignedRoute($name, now()->addDays(30), ['booking' => $booking->id, ...EnsureFormKey::keep()]));
    }

    private function page(Request $request, ClubSession $session, array $page): View
    {
        $session->load('programme.sport', 'location', 'coach.user');
        abort_if($session->cancelled_at || $session->starts_at->isPast() || ! $session->programme->is_active, 404);
        $parent = $this->codes->holder($page['pass'] ?? null);
        $bookings = app(Bookings::class);

        return view('site.book-session', [
            ...$page, 'session' => $session, 'sent' => $page['sent'] ?? null, 'pass' => $parent ? $page['pass'] : null,
            'players' => $parent ? Player::of($parent)->where('is_active', true)->with('guardian.user', 'membership.plan')->orderBy('id')->get()->map(fn (Player $player) => [
                'id' => $player->id, 'name' => $player->name, 'price' => $bookings->priceFor($session, $player),
                'problem' => $bookings->problem($session, $player, $bookings->held($player))['message'] ?? null,
            ]) : null,
        ]);
    }
}
