<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\Section;
use App\Http\Controllers\Api\CoachAreaController;
use App\Http\Resources\SessionResource;
use App\Models\ClubSession;
use App\Services\Timetable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

/** All dates of all classes and trials, and what can be done with one of them. */
class CalendarController
{
    public function index(Request $request, Timetable $timetable): AnonymousResourceCollection
    {
        $data = $request->validate([
            'from' => ['required', 'date_format:Y-m-d'], 'to' => ['required', 'date_format:Y-m-d', 'after_or_equal:from'],
            'kind' => ['nullable', 'in:trial,class'], 'location_id' => ['nullable', 'integer'], 'coach_id' => ['nullable', 'integer'],
        ]);
        abort_if(Carbon::parse($data['from'])->diffInDays($data['to']) > 62, 422, 'Please choose a shorter time.');
        $timetable->keepFilled();

        return SessionResource::collection(ClubSession::whereBetween('held_on', [$data['from'], $data['to']])
            ->when($data['kind'] ?? null, fn ($query, $kind) => $query->whereHas('programme', fn ($programme) => $programme->where('kind', $kind)))
            ->when($data['location_id'] ?? null, fn ($query, $id) => $query->where('location_id', $id))
            ->when($data['coach_id'] ?? null, fn ($query, $id) => $query->where('coach_id', $id))
            ->with(SessionResource::WITH)->withFreeCount()->orderBy('starts_at')->orderBy('id')->get());
    }

    /** The players are only in it for roles that can see bookings. */
    public function show(Request $request, ClubSession $session): JsonResponse
    {
        return response()->json(['data' => $request->user()->may(Section::Bookings)
            ? CoachAreaController::roster($session)
            : ['session' => new SessionResource($session->load(SessionResource::WITH)), 'bookings' => null]]);
    }

    public function update(Request $request, ClubSession $session, Timetable $timetable): JsonResponse
    {
        $timetable->updateSession($session, $request->validate(
            ['coach_id' => ['present', 'nullable', 'integer', Rule::exists('coaches', 'id')], 'capacity' => ['required', 'integer', 'between:1,200']],
            [], ['coach_id' => 'coach', 'capacity' => 'number of places'],
        ));

        return $this->show($request, $session);
    }

    public function cancel(Request $request, ClubSession $session, Timetable $timetable): JsonResponse
    {
        $timetable->cancelSession($session, $request->validate(['reason' => ['nullable', 'string', 'max:200']])['reason'] ?? null);

        return $this->show($request, $session);
    }
}
