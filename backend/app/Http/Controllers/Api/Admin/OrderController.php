<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\OrderStatus;
use App\Models\Order;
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

        $orders = Order::search($request->query('search'))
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

    /** For payments the club takes itself. Stripe decides the status of everything paid online. */
    public function update(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate(['status' => ['required', Rule::in([OrderStatus::Requested->value, OrderStatus::Active->value, OrderStatus::Cancelled->value])]]);

        if ($order->stripe_session_id) {
            throw new ApiError('paid_online', 'This membership was paid online. Change or cancel it in the Stripe Dashboard and it updates here.');
        }

        $order->update([...$data, 'paid_at' => $data['status'] === OrderStatus::Active->value ? ($order->paid_at ?? now()) : null]);

        return response()->json(['data' => $this->summary($order)]);
    }

    private function summary(Order $order): array
    {
        return [
            ...$order->only('id', 'code', 'plan_name', 'price_pence', 'billing_type', 'name', 'email', 'phone', 'status', 'paid_at', 'created_at'),
            'status_label' => $order->status->label(),
            'paid_online' => $order->stripe_session_id !== null,
        ];
    }
}
