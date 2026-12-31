<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Http\Resources\PaymentResource;
use App\Models\Membership;
use App\Models\Payment;
use App\Services\Payments;
use App\Support\ApiError;
use App\Support\Period;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class PaymentController
{
    public function __construct(private Payments $payments) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'status' => ['nullable', Rule::enum(PaymentStatus::class)], 'method' => ['nullable', Rule::enum(PaymentMethod::class)],
            'from' => ['nullable', 'date_format:Y-m-d'], 'to' => ['nullable', 'date_format:Y-m-d'], 'per_page' => ['nullable', 'integer', 'between:1,100'],
        ]);
        $payments = self::filtered($request);
        $paid = (clone $payments)->where('status', PaymentStatus::Paid)->sum('amount_pence');

        return PaymentResource::collection($payments->with('player')->paginate($request->integer('per_page', 20)))->additional(['paid_pence' => (int) $paid]);
    }

    public static function filtered(Request $request)
    {
        return Payment::search($request->query('search'))
            // Payment pages someone only looked at are noise, unless the club asks for them.
            ->when($request->query('status'), fn ($query, $status) => $query->where('status', $status), fn ($query) => $query->where('status', '!=', PaymentStatus::Cancelled))
            ->when($request->query('method'), fn ($query, $method) => $query->where('method', $method))
            ->when($request->query('from'), fn ($query, $from) => $query->whereRaw('coalesce(paid_at, created_at) >= ?', [Period::startOf($from)]))
            ->when($request->query('to'), fn ($query, $to) => $query->whereRaw('coalesce(paid_at, created_at) < ?', [Period::startOf($to, addDays: 1)]))
            ->orderByDesc('id');
    }

    /** Money the club has taken itself. */
    public function paid(Request $request, Payment $payment): PaymentResource
    {
        $data = $request->validate([
            'method' => ['required', Rule::in(PaymentMethod::OFFLINE)], 'reference' => ['nullable', 'string', 'max:120'],
            'paid_on' => ['nullable', 'date_format:Y-m-d', 'before_or_equal:'.Membership::today()->toDateString()],
        ], ['method.*' => 'Please choose how it was paid.', 'paid_on.*' => 'Please choose today or an earlier day.']);

        if (! $payment->isOpen()) {
            throw new ApiError('not_open', 'This payment is already '.mb_strtolower($payment->status->label()).'.', 409);
        }

        $today = Membership::today()->toDateString();
        $paidAt = isset($data['paid_on']) && $data['paid_on'] !== $today ? CarbonImmutable::parse($data['paid_on'].' 12:00', config('club.timezone'))->utc() : null;
        $this->payments->closePage($payment);
        $this->payments->settle($payment, PaymentMethod::from($data['method']), $data['reference'] ?? null, paidAt: $paidAt);

        return $this->resource($payment);
    }

    public function refund(Payment $payment): PaymentResource
    {
        if ($payment->status !== PaymentStatus::Paid) {
            throw new ApiError('not_paid', 'Only a paid payment can be refunded.', 409);
        }
        if ($payment->method === PaymentMethod::Online && ! $this->payments->isDemo()) {
            throw new ApiError('paid_online', 'This was paid by card online. Refund it in the Stripe Dashboard and it updates here.', 409);
        }

        $this->payments->refunded($payment);

        return $this->resource($payment);
    }

    /** The club no longer waits for this payment. */
    public function cancel(Payment $payment): PaymentResource
    {
        if (! $payment->isOpen()) {
            throw new ApiError('not_open', 'This payment is already '.mb_strtolower($payment->status->label()).'.', 409);
        }

        $this->payments->drop($payment);

        return $this->resource($payment);
    }

    private function resource(Payment $payment): PaymentResource
    {
        return new PaymentResource($payment->refresh()->load('player'));
    }
}
