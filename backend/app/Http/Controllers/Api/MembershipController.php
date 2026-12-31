<?php

namespace App\Http\Controllers\Api;

use App\Enums\PaymentStatus;
use App\Http\Resources\PaymentResource;
use App\Models\Booking;
use App\Models\Membership;
use App\Models\MembershipPlan;
use App\Models\Payment;
use App\Models\Player;
use App\Services\Memberships;
use App\Services\Payments;
use App\Services\Shop;
use App\Support\ApiError;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

/** Buying, renewing, changing and cancelling a plan, and everything a family has paid. */
class MembershipController
{
    public function __construct(private Shop $shop, private Memberships $memberships, private Payments $payments) {}

    public function show(Request $request, int $child): JsonResponse
    {
        return $this->page($this->player($request, $child));
    }

    public function choose(Request $request, int $child): JsonResponse
    {
        $payment = $this->shop->choose($this->player($request, $child), $request->only('plan_id', 'programme_id', 'starts_on'));

        return $this->toPay($request, $payment);
    }

    public function change(Request $request, int $child): JsonResponse
    {
        $player = $this->player($request, $child);
        $data = $request->validate(['plan_id' => ['required', 'integer', Rule::exists('membership_plans', 'id')->where('is_active', true)]], ['plan_id.*' => 'Please choose a plan.']);
        $this->memberships->changePlan($this->membership($player), MembershipPlan::findOrFail($data['plan_id']));

        return $this->page($player);
    }

    public function cancel(Request $request, int $child): JsonResponse
    {
        $player = $this->player($request, $child);
        $this->memberships->cancel($this->membership($player));

        return $this->page($player);
    }

    public function keep(Request $request, int $child): JsonResponse
    {
        $player = $this->player($request, $child);
        $this->memberships->keep($this->membership($player));

        return $this->page($player);
    }

    public function payments(Request $request): AnonymousResourceCollection
    {
        return PaymentResource::collection(Payment::forFamily($request->user())->with('player')->latest('id')->limit(100)->get())
            ->additional(['meta' => ['pays_online' => $this->payments->enabled()]]);
    }

    public function pay(Request $request, int $payment): JsonResponse
    {
        $payment = Payment::forFamily($request->user())->findOrFail($payment);
        // A plan may have been switched off or the child may have become a member in the meantime.
        if ($payment->isOpen() && $payment->plan && ! $payment->is_request && $problem = $this->memberships->buyProblem($payment->player)) {
            throw new ApiError('not_possible', $problem, 409);
        }

        return $this->toPay($request, $payment);
    }

    public function payBooking(Request $request, int $booking): JsonResponse
    {
        $booking = Booking::whereHas('player', fn ($player) => $player->of($request->user()))->with('session.programme', 'player.guardian.user')->findOrFail($booking);
        if (! $booking->owesPayment()) {
            throw new ApiError('nothing_to_pay', 'There is nothing to pay for this booking.', 409);
        }

        return $this->toPay($request, $this->payments->forBooking($booking));
    }

    /** After the payment page. The answer of the bank may not be here yet. */
    public function payment(Request $request, int $payment): PaymentResource
    {
        $payment = Payment::whereHas('guardian', fn ($guardian) => $guardian->where('user_id', $request->user()->id))->findOrFail($payment);
        rescue(fn () => $this->payments->refresh($payment));

        return new PaymentResource($payment->load('player'));
    }

    private function toPay(Request $request, Payment $payment): JsonResponse
    {
        $request->validate(['return_to' => ['nullable', 'string', 'max:500']]);
        $url = $this->shop->pageFor($payment, $request->input('return_to'));

        return response()->json(['data' => ['payment' => new PaymentResource($payment->refresh()->load('player')), 'url' => $url]], $payment->status === PaymentStatus::Paid ? 200 : 201);
    }

    private function page(Player $player): JsonResponse
    {
        return response()->json(['data' => $this->shop->page($player->refresh())]);
    }

    private function player(Request $request, int $id): Player
    {
        return Player::of($request->user())->with('guardian.user', 'membership.plan')->findOrFail($id);
    }

    private function membership(Player $player): Membership
    {
        abort_unless($player->membership !== null, 404);

        return $player->membership;
    }
}
