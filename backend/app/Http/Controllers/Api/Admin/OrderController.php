<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Order;
use App\Services\Payments;
use App\Support\ApiError;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Memberships bought on the website. */
class OrderController
{
    public function index(Request $request): JsonResponse
    {
        $request->validate(['status' => ['nullable', Rule::enum(OrderStatus::class)], 'per_page' => ['nullable', 'integer', 'between:1,100']]);

        $orders = Order::with('payment')->search($request->query('search'))
            ->when($request->query('status'), fn ($query, $status) => $query->where('status', $status))
            ->latest('id')
            ->paginate($request->integer('per_page', 20));

        return response()->json([
            'data' => array_map($this->summary(...), $orders->items()),
            'meta' => ['current_page' => $orders->currentPage(), 'last_page' => $orders->lastPage(), 'total' => $orders->total(), 'from' => $orders->firstItem(), 'to' => $orders->lastItem()],
        ]);
    }

    public function show(Order $order): JsonResponse
    {
        return response()->json(['data' => [
            ...$this->summary($order),
            ...$order->only('gender', 'date_of_birth', 'school_year', 'guardian_name', 'home_phone', 'emergency_name', 'emergency_phone', 'medical', 'photo_consent', 'marketing_consent', 'lta_registration'),
            'date_of_birth' => $order->date_of_birth->toDateString(),
        ]]);
    }

    /** For payments the club takes itself. The membership starts and the family gets an account. */
    public function update(Request $request, Order $order, Payments $payments): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in([OrderStatus::Active->value, OrderStatus::Cancelled->value])],
            'method' => ['required_if:status,active', 'nullable', Rule::in(PaymentMethod::OFFLINE)], 'reference' => ['nullable', 'string', 'max:120'],
        ], ['status.*' => 'Please choose what happened.', 'method.*' => 'Please choose how it was paid.']);

        if ($order->status === OrderStatus::Active) {
            throw new ApiError('paid', 'This membership is paid. You can change or cancel it on the page of the player.', 409);
        }

        $payment = $order->payment ?? $payments->forOrder($order);
        if ($data['status'] === OrderStatus::Active->value) {
            $payments->closePage($payment);
            $payments->settle($payment, PaymentMethod::from($data['method']), $data['reference'] ?? null);
        } else {
            $payments->drop($payment);
            $order->update(['status' => OrderStatus::Cancelled]);
        }
        $order->refresh();

        return response()->json(['data' => $this->summary($order)]);
    }

    private function summary(Order $order): array
    {
        return [
            ...$order->only('id', 'code', 'plan_name', 'price_pence', 'billing_type', 'name', 'email', 'phone', 'status', 'paid_at', 'created_at', 'player_id', 'source'),
            'status_label' => $order->status->label(),
            'paid_online' => $order->payment?->method === PaymentMethod::Online,
            'starts_on' => $order->starts_on?->format('Y-m-d'),
        ];
    }
}
