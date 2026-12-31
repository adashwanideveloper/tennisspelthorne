<?php

namespace App\Http\Resources;

use App\Models\Payment;
use App\Support\Money;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Payment */
class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'description' => $this->description,
            'player' => $this->player?->only('id', 'code', 'name'),
            'payer' => $this->payer_name,
            'email' => $this->payer_email,
            'amount_pence' => $this->amount_pence,
            'amount' => Money::show($this->amount_pence),
            'status' => $this->status,
            'status_label' => $this->status->label(),
            'is_open' => $this->isOpen(),
            'method' => $this->method,
            'method_label' => $this->method?->label(),
            'reference' => $this->reference,
            'for' => $this->booking_id ? 'booking' : 'membership',
            'booking_id' => $this->booking_id,
            'period_from' => $this->period_from?->format('Y-m-d'),
            'period_to' => $this->period_to?->format('Y-m-d'),
            'paid_at' => $this->paid_at?->toIso8601String(),
            'refunded_at' => $this->refunded_at?->toIso8601String(),
            'created_at' => $this->created_at->toIso8601String(),
            // The receipt, and the page to pay while it is open.
            'path' => route('site.payment', $this->token, absolute: false),
        ];
    }
}
