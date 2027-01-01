<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\Level;
use App\Enums\ProgrammeKind;
use App\Enums\Section;
use App\Http\Resources\ProgrammeResource;
use App\Models\Player;
use App\Models\Programme;
use App\Services\Bookings;
use App\Services\Timetable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Classes and trials, with their weekly players (batches). */
class ProgrammeController
{
    public function __construct(private Timetable $timetable) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate(['kind' => ['nullable', 'in:trial,class'], 'status' => ['nullable', 'in:active,inactive'], 'location_id' => ['nullable', 'integer'], 'per_page' => ['nullable', 'integer', 'between:1,100']]);

        return ProgrammeResource::collection(Programme::with('sport', 'location', 'coach.user')->withCount('players', 'coming')
            ->search($request->query('search'))
            ->when($filters['kind'] ?? null, fn ($query, $kind) => $query->where('kind', $kind))
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('is_active', $status === 'active'))
            ->when($filters['location_id'] ?? null, fn ($query, $id) => $query->where('location_id', $id))
            ->orderByDesc('is_active')->orderBy('kind')->orderBy('name')->orderBy('id')->paginate($request->integer('per_page', 20)));
    }

    /** The weekly players are only in it for roles that can see bookings. */
    public function show(Request $request, Programme $programme): JsonResponse
    {
        $players = $request->user()->may(Section::Bookings) ? $programme->players()->orderBy('first_name')->get() : null;

        return response()->json(['data' => [
            ...$this->resource($programme)->resolve(),
            'players' => $players?->map(fn (Player $player) => [...$player->only('id', 'code', 'name', 'age'), 'status' => $player->status()]),
            'sessions' => $programme->coming()->orderBy('starts_at')->get()->map(fn ($session) => ['id' => $session->id, 'date' => $session->held_on->format('Y-m-d'), 'times' => $session->times(), 'seats_taken' => $session->seats_taken, 'capacity' => $session->capacity]),
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        return $this->resource($this->timetable->create($this->validated($request)))->response()->setStatusCode(201);
    }

    public function update(Request $request, Programme $programme): ProgrammeResource
    {
        $this->timetable->update($programme, $this->validated($request, $programme));

        return $this->resource($programme);
    }

    /** Switched off: no new bookings and no new dates. What is booked goes ahead. */
    public function updateStatus(Request $request, Programme $programme): ProgrammeResource
    {
        $programme->update($request->validate(['is_active' => ['required', 'boolean']]));
        $this->timetable->fill($programme);

        return $this->resource($programme);
    }

    public function addPlayer(Request $request, Programme $programme, Bookings $bookings): JsonResponse
    {
        $data = $request->validate(['player_id' => ['required', 'integer', Rule::exists('players', 'id')->where('is_active', true)]], ['player_id.*' => 'Please choose a player.']);
        $booked = $bookings->enrol($programme, Player::findOrFail($data['player_id']));

        return response()->json(['data' => ['booked' => $booked, 'dates' => $programme->coming()->count()]], 201);
    }

    public function removePlayer(Programme $programme, Player $player, Bookings $bookings): JsonResponse
    {
        abort_unless($programme->players()->whereKey($player->id)->exists(), 404);
        $bookings->leave($programme, $player);

        return response()->json(['message' => 'Removed from the class.']);
    }

    private function resource(Programme $programme): ProgrammeResource
    {
        return new ProgrammeResource($programme->load('sport', 'location', 'coach.user')->loadCount('players', 'coming'));
    }

    private function validated(Request $request, ?Programme $programme = null): array
    {
        $isTrial = $request->input('kind') === 'trial';
        $data = $request->validate([
            'kind' => ['required', Rule::enum(ProgrammeKind::class)],
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'sport_id' => ['required', 'integer', Rule::exists('sports', 'id')],
            'location_id' => ['required', 'integer', Rule::exists('locations', 'id')],
            'coach_id' => ['nullable', 'integer', Rule::exists('coaches', 'id')],
            'level' => ['required', Rule::enum(Level::class)],
            'age_min' => ['required', 'integer', 'between:2,99'],
            'age_max' => ['required', 'integer', 'between:2,99', 'gte:age_min'],
            'capacity' => ['required', 'integer', 'between:1,200'],
            'weekly' => ['required', 'boolean'],
            'starts_on' => ['required', 'date_format:Y-m-d'],
            'ends_on' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:starts_on'],
            'start_time' => ['required', 'date_format:H:i'],
            'duration_minutes' => ['required', 'integer', 'between:15,480'],
            'open_to' => ['required', 'in:all,members'],
            'free_places' => ['nullable', 'integer', 'between:0,200'],
            'price_pence' => ['nullable', 'integer', 'between:0,100000'],
            'booking_hours' => ['required', 'integer', 'between:0,336'],
            'cancel_hours' => ['required', 'integer', 'between:0,336'],
        ], ['age_max.gte' => 'The oldest age must be the same as the youngest or higher.', 'ends_on.after_or_equal' => 'The last day must be after the first day.'], [
            'sport_id' => 'sport', 'location_id' => 'location', 'coach_id' => 'coach', 'age_min' => 'youngest age', 'age_max' => 'oldest age', 'capacity' => 'number of places',
            'starts_on' => 'first day', 'ends_on' => 'last day', 'start_time' => 'start time', 'duration_minutes' => 'length', 'price_pence' => 'price', 'free_places' => 'free places',
        ]);

        if (! $programme?->exists && $data['starts_on'] < now(config('club.timezone'))->toDateString() && ! $data['weekly']) {
            throw ValidationException::withMessages(['starts_on' => 'Please choose today or a later date.']);
        }

        // Only trials have free places. Classes belong to the membership, and one that is open to all can have a price for everyone else.
        return [
            ...$data,
            'open_to' => $isTrial ? 'all' : $data['open_to'],
            'free_places' => $isTrial ? ($data['free_places'] ?? null) : null,
            'price_pence' => $isTrial || $data['open_to'] === 'all' ? ($data['price_pence'] ?? 0) : 0,
            'ends_on' => $data['weekly'] ? ($data['ends_on'] ?? null) : null,
        ];
    }
}
