<?php

namespace App\Models;

use App\Casts\Secret;
use App\Enums\BillingType;
use App\Enums\Gender;
use App\Enums\OrderStatus;
use App\Models\Concerns\HasCode;
use App\Models\Concerns\Searchable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

/** The membership form of the website, as it was filled in. The money is in its payment. */
#[Fillable(['token', 'membership_plan_id', 'plan_name', 'price_pence', 'billing_type', 'first_name', 'last_name', 'gender', 'date_of_birth', 'school_year', 'guardian_name', 'email', 'phone', 'home_phone', 'emergency_name', 'emergency_phone', 'medical', 'photo_consent', 'marketing_consent', 'lta_registration', 'status', 'terms_accepted_at', 'paid_at', 'starts_on', 'player_id', 'source'])]
class Order extends Model
{
    use HasCode, Searchable;

    public static function codePrefix(): string
    {
        return 'ORD';
    }

    public static function searchColumns(): array
    {
        return ['code', 'plan_name', 'first_name', 'last_name', 'guardian_name', 'email', 'phone'];
    }

    protected function casts(): array
    {
        return [
            'billing_type' => BillingType::class, 'status' => OrderStatus::class, 'gender' => Gender::class,
            'date_of_birth' => 'date:Y-m-d', 'starts_on' => 'date:Y-m-d', 'medical' => Secret::class,
            'photo_consent' => 'boolean', 'marketing_consent' => 'boolean', 'lta_registration' => 'boolean',
            'terms_accepted_at' => 'datetime', 'paid_at' => 'datetime',
        ];
    }

    public function payment(): HasOne
    {
        return $this->hasOne(Payment::class);
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(MembershipPlan::class, 'membership_plan_id');
    }

    protected function name(): Attribute
    {
        return Attribute::get(fn () => "{$this->first_name} {$this->last_name}");
    }

    /** Who our emails are addressed to. */
    protected function contactName(): Attribute
    {
        return Attribute::get(fn () => $this->guardian_name ?? $this->name);
    }
}
