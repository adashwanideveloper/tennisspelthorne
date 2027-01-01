<?php

namespace App\Http\Controllers\Api;

use App\Enums\Gender;
use App\Http\Middleware\EnsureFormKey;
use App\Http\Resources\SessionResource;
use App\Models\Booking;
use App\Models\ClubSession;
use App\Models\MembershipPlan;
use App\Services\Payments;
use App\Services\Shop;
use App\Services\WebsiteForms;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/** The three forms for other websites that build their own design. Every request needs a key, see docs/WEBSITE-FORMS.md. */
class FormController
{
    public function __construct(private WebsiteForms $forms, private Payments $payments) {}

    /** The choices in the forms. */
    public function options(): JsonResponse
    {
        return response()->json(['data' => [
            'programmes' => config('site.programmes'), 'experience' => config('site.experience'), 'days' => config('site.days'), 'genders' => array_column(Gender::cases(), 'value'),
            'plans' => MembershipPlan::onSale()->get()->map(fn (MembershipPlan $plan) => Shop::planFacts($plan)),
            'pays_online' => $this->payments->enabled(),
        ]]);
    }

    /** Free sessions with a place, in the next three weeks. */
    public function sessions(): JsonResponse
    {
        return response()->json(['data' => $this->forms->openTrials()->map(fn (ClubSession $session) => [
            ...(new SessionResource($session))->resolve(), 'group' => WebsiteForms::GROUPS[WebsiteForms::groupOf($session->programme)],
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

    /** For new players. A registered family gets the error `registered` and books in the app. */
    public function booking(Request $request): JsonResponse
    {
        $data = $request->validate(['session_id' => ['required', 'integer', 'exists:club_sessions,id']], ['session_id.*' => 'Please choose a session.']);
        $booking = $this->forms->bookAsNew(ClubSession::with('programme')->findOrFail($data['session_id']), $request->all(), EnsureFormKey::source($request));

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
