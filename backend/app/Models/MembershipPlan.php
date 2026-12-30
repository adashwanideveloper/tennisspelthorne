<?php

namespace App\Models;

use App\Enums\BillingType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['name', 'description', 'price_pence', 'billing_type', 'validity_count', 'validity_unit', 'session_limit', 'is_active'])]
class MembershipPlan extends Model
{
    public const VALIDITY_UNITS = ['day', 'week', 'month', 'year'];

    protected $attributes = ['is_active' => true];

    protected function casts(): array
    {
        return ['billing_type' => BillingType::class, 'is_active' => 'boolean'];
    }
}
