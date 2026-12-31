<?php

namespace App\Http\Controllers\Api;

use App\Enums\CodePurpose;
use App\Enums\Gender;
use App\Enums\Role;
use App\Http\Middleware\EnsureFormKey;
use App\Http\Resources\SessionResource;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\MembershipPlan;
use App\Models\Player;
use App\Services\Bookings;
use App\Services\MemberCodes;
use App\Services\Payments;
use App\Services\Shop;
use App\Services\WebsiteForms;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/** The three forms for other websites that build their own design. Every request needs a key, see docs/WEBSITE-FORMS.md. */
class FormController
{
    public function __construct(private WebsiteForms $forms, private Payments $payments, private MemberCodes $codes) {}

    /** The choices in the forms. */
    public function options(): JsonResponse
    {
        return response()->json(['data' => [
            'programmes' => config('site.programmes'), 'experience' => config('site.experience'), 'days' => config('site.days'), 'genders' => array_column(Gender::cases(), 'value'),
            'plans' => MembershipPlan::onSale()->get()->map(fn (MembershipPlan $plan) => Shop::planFacts($plan)),
            'pays_online' => $this->payments->enabled(),
        ]]);
    }

    public function sessions(Request $request): JsonResponse
    {
        $kind = $request->validate(['kind' => ['nullable', 'in:trial,class']])['kind'] ?? null;

        return response()->json(['data' => $this->forms->openSessions($kind)->map(fn (ClubSession $session) => [
            ...(new SessionResource($session))->resolve(), 'open_to' => $session->programme->open_to,
        ])]);
    }

    public function enquiry(Request $request): JsonResponse
    {
        $entry = $this->forms->enquiry($request->all(), EnsureFormKey::source($request));

        return response()->json(['data' => ['id' => $entry->code, 'message' => 'Thank you, we have your request.']], 201);
    }

    public function membership(Request $request): JsonResponse
    {
        $plan = MembershipPlan::onSale()->find((int) $request->input('plan_id')) ?? throw ValidationException::withMessages(['plan_id' => 'Please choose a plan.']);
        $order = $this->forms->order($plan, $request->all(), EnsureFormKey::source($request));

        return response()->json(['data' => [
            'id' => $order->code, 'status' => $order->status, 'message' => $this->payments->enabled() ? 'Please open the payment page. The membership starts when the payment has arrived.' : 'Thank you. We will contact you to arrange the payment.',
            'payment_url' => $this->payments->enabled() ? route('site.payment.open', $order->payment->token) : null,
        ]], 201);
    }

    /** Step 1 for people who have an account. */
    public function code(Request $request): JsonResponse
    {
        $data = $request->validate(['login' => ['required', 'string', 'max:255']]);

        return response()->json(['data' => $this->codes->send($data['login'], CodePurpose::Booking, [Role::Parent])]);
    }

    /** Step 2: the pass and the players it can book for. */
    public function verify(Request $request): JsonResponse
    {
        $data = $request->validate(['login' => ['required', 'string', 'max:255'], 'code' => ['required', 'digits:6'], 'session_id' => ['nullable', 'integer', 'exists:club_sessions,id']]);
        $parent = $this->codes->redeem($data['login'], $data['code'], CodePurpose::Booking, [Role::Parent])
            ?? throw ValidationException::withMessages(['code' => 'That code is not right or has expired.']);
        $session = isset($data['session_id']) ? ClubSession::with('programme')->find($data['session_id']) : null;
        $bookings = app(Bookings::class);

        return response()->json(['data' => [
            'member_pass' => $this->codes->pass($parent),
            'players' => Player::of($parent)->where('is_active', true)->with('guardian.user', 'membership.plan')->orderBy('id')->get()->map(fn (Player $player) => [
                'id' => $player->id, 'name' => $player->name,
                ...($session ? ['problem' => $bookings->problem($session, $player, $bookings->held($player))['message'] ?? null, 'price_pence' => $bookings->priceFor($session, $player)] : []),
            ]),
        ]]);
    }

    /** With `member_pass` and `player_id` for families with an account, or with everybody's details for new ones. */
    public function booking(Request $request): JsonResponse
    {
        $data = $request->validate(['session_id' => ['required', 'integer', 'exists:club_sessions,id'], 'member_pass' => ['nullable', 'string', 'max:2000']], ['session_id.*' => 'Please choose a session.']);
        $session = ClubSession::with('programme')->findOrFail($data['session_id']);
        $source = EnsureFormKey::source($request);

        if ($pass = $data['member_pass'] ?? null) {
            $parent = $this->codes->holder($pass) ?? throw ValidationException::withMessages(['member_pass' => 'This took too long. Please ask for a new code.']);
            $booking = $this->forms->bookAsMember($session, $parent, $request->input('player_id'), $source);
        } else {
            $booking = $this->forms->bookAsNew($session, $request->all(), $source);
        }

        return response()->json(['data' => $this->confirmation($booking)], 201);
    }

    private function confirmation(Booking $booking): array
    {
        return [
            'id' => $booking->code, 'player' => $booking->player->name, 'session' => $booking->session->programme->name, 'when' => $booking->session->when(), 'price_pence' => $booking->price_pence,
            'payment_url' => $booking->owesPayment() && $this->payments->enabled() ? route('site.payment.open', $this->payments->forBooking($booking)->token) : null,
        ];
    }
}
