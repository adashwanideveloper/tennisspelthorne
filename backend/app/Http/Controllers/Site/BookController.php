<?php

namespace App\Http\Controllers\Site;

use App\Http\Middleware\EnsureFormKey;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Services\Payments;
use App\Services\WebsiteForms;
use Carbon\CarbonInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

/**
 * Booking a free session, on our own website and inside others. Only for new players: registered families
 * use the app. Browsers block cookies inside other websites, so a page with mistakes is shown again at once
 * instead of being remembered in the session.
 */
class BookController
{
    public function __construct(private WebsiteForms $forms) {}

    /** Step 1: the free sessions of the next three weeks. */
    public function index(Request $request): View
    {
        $sessions = $this->forms->openTrials();
        $group = is_string($request->query('group')) && isset(WebsiteForms::GROUPS[$request->query('group')]) ? $request->query('group') : null;
        $has = fn (string $key) => $sessions->contains(fn (ClubSession $session) => WebsiteForms::groupOf($session->programme) === $key);

        return view('site.book', [
            'groups' => array_filter(WebsiteForms::GROUPS, fn (string $key) => $key === $group || $has($key), ARRAY_FILTER_USE_KEY),
            'group' => $group,
            'weeks' => $sessions->filter(fn (ClubSession $session) => ! $group || WebsiteForms::groupOf($session->programme) === $group)->groupBy($this->week(...)),
        ]);
    }

    /** Step 2: who will play. */
    public function show(ClubSession $session): View
    {
        return $this->page($session);
    }

    public function store(Request $request, ClubSession $session): View|RedirectResponse
    {
        $page = $this->page($session);

        try {
            $booking = $this->forms->bookAsNew($session, $request->all(), EnsureFormKey::source($request));
        } catch (ValidationException $e) {
            $request->flash();

            return $page->with('session', $session->refresh())->withErrors($e->errors());
        }

        return redirect()->to(URL::temporarySignedRoute(app()->bound('form.key') ? 'embed.booked' : 'site.booked', now()->addDays(30), ['booking' => $booking->id, ...EnsureFormKey::keep()]));
    }

    /** The confirmation, with the payment if there is one. */
    public function done(Booking $booking, Payments $payments): View
    {
        $booking->load('session.programme', 'session.location', 'session.coach.user', 'player.guardian.user');
        $payment = $booking->owesPayment() && $payments->enabled() ? $payments->forBooking($booking) : null;

        return view('site.booked', ['booking' => $booking, 'payment' => $payment]);
    }

    /** The timetable of the classes, seven days at a time. Players book them in the app. */
    public function classes(Request $request): View
    {
        $today = now(config('club.timezone'))->startOfDay();
        $weeks = $this->forms->classes()->groupBy(fn (ClubSession $session) => intdiv((int) round($today->diffInDays($session->localStart()->startOfDay())), 7));
        $week = $request->integer('week');
        $week = $weeks->has($week) ? $week : $weeks->keys()->first();

        return view('site.classes', [
            'weeks' => $weeks->map(fn ($sessions, int $number) => $number === 0 ? 'Next 7 days' : 'From '.$today->copy()->addDays($number * 7)->format('j F')),
            'week' => $week,
            'sessions' => $weeks[$week] ?? [],
        ]);
    }

    /** "This week", "Next week" or "From Monday 11 January" */
    private function week(ClubSession $session): string
    {
        $monday = $session->localStart()->startOfWeek(CarbonInterface::MONDAY);
        $thisMonday = now(config('club.timezone'))->startOfWeek(CarbonInterface::MONDAY);

        return match ((int) round($thisMonday->diffInDays($monday))) {
            0 => 'This week',
            7 => 'Next week',
            default => 'From '.$monday->format('l j F'),
        };
    }

    private function page(ClubSession $session): View
    {
        $session->load('programme.sport', 'location', 'coach.user');
        abort_if(! $session->programme->isTrial() || $session->cancelled_at || $session->starts_at->isPast() || ! $session->programme->is_active, 404);

        return view('site.book-session', ['session' => $session]);
    }
}
