<?php

namespace App\Http\Controllers\Api;

use App\Http\Resources\BookingResource;
use App\Http\Resources\SessionResource;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Player;
use App\Services\Bookings;
use App\Services\Journey;
use App\Services\Timetable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/** Finding and booking trials and classes. A child who logs in can look at their own bookings, but not change them. */
class BookingController
{
    public function __construct(private Bookings $bookings) {}

    /** Everything that fits the child in the next three weeks. The app sorts it by day and filters it. */
    public function sessions(Request $request, Timetable $timetable): JsonResponse
    {
        $data = $request->validate(['kind' => ['required', 'in:trial,class'], 'player_id' => ['nullable', 'integer'], 'booking_id' => ['nullable', 'integer']]);
        $player = isset($data['player_id']) ? $this->player($request, $data['player_id']) : null;
        // Looking for another date for a booking that exists.
        $moving = isset($data['booking_id']) ? $this->booking($request, $data['booking_id']) : null;
        $held = $player ? $this->bookings->held($player) : null;
        $timetable->keepFilled();

        $sessions = ClubSession::goingAhead()->upcoming()
            ->where('starts_at', '<', now(config('club.timezone'))->startOfDay()->addDays(config('club.booking.days_ahead'))->utc())
            ->whereHas('programme', fn ($programme) => $programme->where('is_active', true)->where('kind', $data['kind']))
            ->with(SessionResource::WITH)->withFreeCount()->orderBy('starts_at')->orderBy('id')->get()
            ->filter(function (ClubSession $session) use ($player) {
                $age = $player?->ageOn($session->localStart());

                return $age === null || ($age >= $session->programme->age_min && $age <= $session->programme->age_max);
            });

        return response()->json([
            'data' => [
                'today' => now(config('club.timezone'))->toDateString(),
                'sessions' => $sessions->map(fn (ClubSession $session) => $this->forPlayer($session, $player, $held, $moving))->values(),
                'notice' => $player && ! $moving && $data['kind'] === 'trial' ? $this->bookings->trialProblem($player) : null,
            ],
        ]);
    }

    public function session(Request $request, ClubSession $session): JsonResponse
    {
        $data = $request->validate(['player_id' => ['nullable', 'integer']]);
        $player = isset($data['player_id']) ? $this->player($request, $data['player_id']) : null;

        return response()->json(['data' => $this->forPlayer($session->load(SessionResource::WITH), $player, $player ? $this->bookings->held($player) : null)]);
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $bookings = Booking::whereHas('player', fn ($player) => $player->of($request->user()))
            ->join('club_sessions', 'club_sessions.id', '=', 'bookings.club_session_id')->select('bookings.*')
            ->with(BookingResource::WITH)
            // A year back is enough for the app.
            ->where('club_sessions.starts_at', '>', now()->subYear())
            ->orderBy('club_sessions.starts_at')->orderBy('bookings.id')->get();

        return BookingResource::collection($bookings);
    }

    public function show(Request $request, int $booking): BookingResource
    {
        return $this->resource($this->booking($request, $booking));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['session_id' => ['required', 'integer', 'exists:club_sessions,id'], 'player_id' => ['required', 'integer'], 'price_pence' => ['required', 'integer', 'min:0']]);
        $booking = $this->bookings->book(ClubSession::with('programme')->findOrFail($data['session_id']), $this->player($request, $data['player_id']), price: $data['price_pence']);

        return $this->resource($booking)->response()->setStatusCode(201);
    }

    public function cancel(Request $request, int $booking): BookingResource
    {
        $booking = $this->booking($request, $booking);
        $this->bookings->cancel($booking);

        return $this->resource($booking);
    }

    public function move(Request $request, int $booking): BookingResource
    {
        $data = $request->validate(['session_id' => ['required', 'integer', 'exists:club_sessions,id'], 'price_pence' => ['required', 'integer', 'min:0']]);
        $booking = $this->booking($request, $booking);
        $this->bookings->move($booking, ClubSession::with('programme')->findOrFail($data['session_id']), price: $data['price_pence']);

        return $this->resource($booking);
    }

    public function journey(Request $request, int $child, Journey $journey): JsonResponse
    {
        return response()->json(['data' => $journey->of($this->player($request, $child))]);
    }

    private function player(Request $request, int $id): Player
    {
        return Player::of($request->user())->with('guardian.user')->findOrFail($id);
    }

    private function booking(Request $request, int $id): Booking
    {
        return Booking::whereHas('player', fn ($player) => $player->of($request->user()))->with('session.programme', 'player.guardian.user')->findOrFail($id);
    }

    private function resource(Booking $booking): BookingResource
    {
        return new BookingResource($booking->unsetRelation('session')->load(BookingResource::WITH));
    }

    private function forPlayer(ClubSession $session, ?Player $player, $held, ?Booking $moving = null): array
    {
        $problem = $player ? $this->bookings->problem($session, $player, $held, moving: $moving) : null;

        return [
            ...(new SessionResource($session))->resolve(),
            'state' => $problem['state'] ?? ($session->seatsLeft() === 0 ? 'full' : 'open'),
            'reason' => $problem['message'] ?? null,
        ];
    }
}
