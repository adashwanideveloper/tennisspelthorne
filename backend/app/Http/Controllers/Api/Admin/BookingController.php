<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\Attendance;
use App\Enums\PaymentMethod;
use App\Http\Controllers\Api\CoachAreaController;
use App\Http\Resources\RosterResource;
use App\Models\Assessment;
use App\Models\AssessmentFile;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\Player;
use App\Services\Assessments;
use App\Services\Bookings;
use App\Services\Payments;
use App\Support\ApiError;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class BookingController
{
    public function __construct(private Bookings $bookings) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'kind' => ['nullable', 'in:trial,class'], 'when' => ['nullable', 'in:coming,past'],
            'status' => ['nullable', 'in:booked,present,absent,cancelled,to_assess,to_pay'], 'per_page' => ['nullable', 'integer', 'between:1,100'],
        ]);

        return RosterResource::collection(self::filtered($request)->with(RosterResource::WITH)->paginate($request->integer('per_page', 20)));
    }

    /** The same filters for the list and the export. */
    public static function filtered(Request $request)
    {
        $filters = $request->query();
        $coming = ($filters['when'] ?? null) === 'coming';

        return Booking::search($request->query('search'))
            ->join('club_sessions', 'club_sessions.id', '=', 'bookings.club_session_id')->select('bookings.*')
            ->when($filters['kind'] ?? null, fn ($query, $kind) => $query->whereHas('session.programme', fn ($programme) => $programme->where('kind', $kind)))
            ->when($filters['when'] ?? null, fn ($query) => $query->where('club_sessions.starts_at', $coming ? '>' : '<=', now()))
            ->when($filters['status'] ?? null, fn ($query, $status) => match ($status) {
                'booked' => $query->live()->whereNull('attendance'),
                'cancelled' => $query->whereNull('is_live'),
                'to_pay' => $query->live()->where('price_pence', '>', 0)->whereNull('paid_at'),
                'to_assess' => $query->live()->where('attendance', Attendance::Present)->whereDoesntHave('assessment')->whereHas('session.programme', fn ($programme) => $programme->where('kind', 'trial')),
                default => $query->live()->where('attendance', $status),
            })
            ->orderBy('club_sessions.starts_at', $coming ? 'asc' : 'desc')->orderByDesc('bookings.id');
    }

    /** Only classes. Nobody at the club registers a player for a free session. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['session_id' => ['required', 'integer', 'exists:club_sessions,id'], 'player_id' => ['required', 'integer', 'exists:players,id']], ['player_id.*' => 'Please choose a player.']);
        $session = ClubSession::with('programme')->findOrFail($data['session_id']);
        throw_if($session->programme->isTrial(), new ApiError('trial', 'Families book free sessions themselves: new players on the website, registered families in the app.'));
        $booking = $this->bookings->book($session, Player::findOrFail($data['player_id']), Bookings::CLUB);

        return CoachAreaController::booking($booking)->response()->setStatusCode(201);
    }

    public function cancel(Booking $booking): RosterResource
    {
        $this->bookings->cancel($booking, Bookings::CLUB);

        return CoachAreaController::booking($booking);
    }

    public function attendance(Request $request, Booking $booking): RosterResource
    {
        $data = $request->validate(['attendance' => ['present', 'nullable', Rule::enum(Attendance::class)]]);
        $this->bookings->mark($booking, Attendance::tryFrom($data['attendance'] ?? ''));

        return CoachAreaController::booking($booking);
    }

    /** The money a family paid at the club. */
    public function paid(Request $request, Booking $booking, Payments $payments): RosterResource
    {
        $data = $request->validate(['paid' => ['required', 'boolean'], 'method' => ['nullable', Rule::in(PaymentMethod::OFFLINE)]]);

        if (! $data['paid']) {
            $payments->undoBookingPayment($booking);
        } elseif ($booking->owesPayment()) {
            $payment = $payments->forBooking($booking);
            $payments->closePage($payment);
            $payments->settle($payment, PaymentMethod::from($data['method'] ?? 'cash'));
        }
        $booking->refresh();

        return CoachAreaController::booking($booking);
    }

    public function assessments(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate(['result' => ['nullable', 'in:approved,not_approved'], 'per_page' => ['nullable', 'integer', 'between:1,100']]);

        return RosterResource::collection(Booking::whereHas('assessment', fn ($assessment) => $assessment->when($filters['result'] ?? null, fn ($query, $result) => $query->where('approved', $result === 'approved')))
            ->search($request->query('search'))->with(RosterResource::WITH)
            ->orderByDesc(Assessment::select('id')->whereColumn('booking_id', 'bookings.id'))->paginate($request->integer('per_page', 20)));
    }

    public function assess(Request $request, Booking $booking, Assessments $assessments): RosterResource
    {
        $assessments->save($booking, null, $request->validate(Assessments::rules(), Assessments::messages()));

        return CoachAreaController::booking($booking);
    }

    public function storeFile(Request $request, Booking $booking, Assessments $assessments): JsonResponse
    {
        return CoachAreaController::saveFile($request, $booking, $assessments);
    }

    public function destroyFile(AssessmentFile $file, Assessments $assessments): JsonResponse
    {
        $assessments->removeFile($file);

        return response()->json(['message' => 'File removed.']);
    }
}
