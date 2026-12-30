<?php

namespace App\Http\Controllers\Api;

use App\Enums\Attendance;
use App\Http\Resources\ProgrammeResource;
use App\Http\Resources\RosterResource;
use App\Http\Resources\SessionResource;
use App\Models\AssessmentFile;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Programme;
use App\Services\Assessments;
use App\Services\Bookings;
use App\Services\Timetable;
use App\Support\ApiError;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Validation\Rule;

/** The app for coaches: their own sessions, attendance and trial results. */
class CoachAreaController
{
    public function sessions(Request $request, Timetable $timetable): JsonResponse
    {
        $timetable->keepFilled();
        $coach = $request->user()->coach;
        $mine = fn () => ClubSession::goingAhead()->where('coach_id', $coach->id)->with(SessionResource::WITH)->withFreeCount();
        $today = now(config('club.timezone'))->startOfDay()->utc();

        return response()->json(['data' => [
            'upcoming' => SessionResource::collection($mine()->where('ends_at', '>=', now())->where('starts_at', '<', $today->copy()->addDays(config('club.booking.days_ahead')))->orderBy('starts_at')->get()),
            // Attendance or a trial result is still missing.
            'to_finish' => SessionResource::collection($mine()->where('ends_at', '<', now())->where('starts_at', '>', now()->subDays(60))
                ->whereHas('bookings', fn ($booking) => $booking->live()->where(fn ($open) => $open->whereNull('attendance')
                    ->orWhere(fn ($trial) => $trial->where('attendance', Attendance::Present)->whereDoesntHave('assessment')->whereHas('session.programme', fn ($programme) => $programme->where('kind', 'trial')))))
                ->orderByDesc('starts_at')->get()),
            'weekly' => ProgrammeResource::collection(Programme::where('coach_id', $coach->id)->where('weekly', true)->where('is_active', true)
                ->with('sport', 'location', 'coach.user')->withCount('players')->get()->sortBy(fn (Programme $programme) => $programme->starts_on->dayOfWeekIso.$programme->start_time)->values()),
        ]]);
    }

    public function session(Request $request, ClubSession $session): JsonResponse
    {
        $this->mine($request, $session);

        return response()->json(['data' => self::roster($session)]);
    }

    public function attendance(Request $request, Booking $booking, Bookings $bookings): RosterResource
    {
        $this->mine($request, $booking->session);
        $data = $request->validate(['attendance' => ['present', 'nullable', Rule::enum(Attendance::class)]]);
        $bookings->mark($booking, Attendance::tryFrom($data['attendance'] ?? ''));

        return self::booking($booking);
    }

    public function assess(Request $request, Booking $booking, Assessments $assessments): RosterResource
    {
        $this->mine($request, $booking->session);
        $data = $request->validate(Assessments::rules(), Assessments::messages());
        $assessments->save($booking, $request->user()->coach, $data);

        return self::booking($booking);
    }

    public function storeFile(Request $request, Booking $booking, Assessments $assessments): JsonResponse
    {
        $this->mine($request, $booking->session);

        return self::saveFile($request, $booking, $assessments);
    }

    public function destroyFile(Request $request, AssessmentFile $file, Assessments $assessments): JsonResponse
    {
        $this->mine($request, $file->assessment->booking->session);
        $assessments->removeFile($file);

        return response()->json(['message' => 'File removed.']);
    }

    /** @return array{session: SessionResource, bookings: JsonResource} */
    public static function roster(ClubSession $session): array
    {
        $bookings = $session->bookings()->with(RosterResource::WITH)->get()->sortBy(fn (Booking $booking) => ($booking->is_live ? '0' : '1').mb_strtolower($booking->player->name))->values();

        return ['session' => new SessionResource($session->load(SessionResource::WITH)), 'bookings' => RosterResource::collection($bookings)];
    }

    public static function booking(Booking $booking): RosterResource
    {
        return new RosterResource(Booking::with(RosterResource::WITH)->findOrFail($booking->id));
    }

    public static function saveFile(Request $request, Booking $booking, Assessments $assessments): JsonResponse
    {
        $request->validate(['file' => AssessmentFile::RULES], ['file.mimes' => 'Please choose a photo, a video (MP4 or MOV), a PDF or a Word document.', 'file.max' => 'A file can be up to 50 MB.', 'file.uploaded' => 'This file is too large for the server.']);

        if (! $booking->assessment) {
            throw new ApiError('no_result', 'Please save the result first.', 409);
        }

        return response()->json(['data' => $assessments->addFile($booking->assessment, $request->file('file'))->toLink()], 201);
    }

    private function mine(Request $request, ClubSession $session): void
    {
        abort_unless($session->coach_id === $request->user()->coach->id, 404);
    }
}
