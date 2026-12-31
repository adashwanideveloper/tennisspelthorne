<?php

namespace App\Models;

use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\Concerns\HasCode;
use App\Models\Concerns\Searchable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Money for a membership or a booking, online or at the club. Its ID is the number on the receipt. */
#[Fillable(['token', 'guardian_id', 'player_id', 'payer_name', 'payer_email', 'membership_plan_id', 'programme_id', 'order_id', 'booking_id', 'description', 'amount_pence', 'status', 'method', 'reference', 'is_request', 'stripe_session_id', 'stripe_invoice_id', 'starts_on', 'period_from', 'period_to', 'paid_at', 'refunded_at'])]
class Payment extends Model
{
    use HasCode, Searchable;

    protected $attributes = [
        'guardian_id' => null, 'player_id' => null, 'payer_email' => null, 'membership_plan_id' => null, 'programme_id' => null, 'order_id' => null, 'booking_id' => null, 'status' => 'pending', 'method' => null, 'reference' => null,
        'is_request' => false, 'stripe_session_id' => null, 'stripe_invoice_id' => null, 'starts_on' => null, 'period_from' => null, 'period_to' => null, 'paid_at' => null, 'refunded_at' => null,
    ];

    protected function casts(): array
    {
        return [
            'status' => PaymentStatus::class, 'method' => PaymentMethod::class, 'amount_pence' => 'integer', 'is_request' => 'boolean',
            'starts_on' => 'date:Y-m-d', 'period_from' => 'date:Y-m-d', 'period_to' => 'date:Y-m-d', 'paid_at' => 'datetime', 'refunded_at' => 'datetime',
        ];
    }

    public static function codePrefix(): string
    {
        return 'PAY';
    }

    public static function searchColumns(): array
    {
        return ['code', 'reference', 'description', 'payer_name', 'payer_email', 'player.code', 'player.first_name', 'player.last_name'];
    }

    public function isOpen(): bool
    {
        return in_array($this->status, [PaymentStatus::Pending, PaymentStatus::Failed], true);
    }

    /** What a family sees: not the times they only looked at the payment page. */
    public function scopeForFamily(Builder $query, User $user): void
    {
        $query->whereHas('guardian', fn ($guardian) => $guardian->where('user_id', $user->id))->where('status', '!=', PaymentStatus::Cancelled);
    }

    public function guardian(): BelongsTo
    {
        return $this->belongsTo(Guardian::class);
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(MembershipPlan::class, 'membership_plan_id');
    }

    public function programme(): BelongsTo
    {
        return $this->belongsTo(Programme::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }
}
