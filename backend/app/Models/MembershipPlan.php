<?php

namespace App\Models;

use App\Enums\BillingType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

#[Fillable(['name', 'description', 'features', 'price_pence', 'billing_type', 'validity_count', 'validity_unit', 'session_limit', 'is_active', 'position'])]
class MembershipPlan extends Model
{
    public const VALIDITY_UNITS = ['day', 'week', 'month', 'year'];

    protected $attributes = ['is_active' => true, 'position' => 0];

    protected static function booted(): void
    {
        static::creating(function (self $plan) {
            $base = Str::slug($plan->name) ?: 'plan';
            $plan->slug = $base;
            for ($number = 2; static::where('slug', $plan->slug)->exists(); $number++) {
                $plan->slug = "{$base}-{$number}";
            }
        });
    }

    protected function casts(): array
    {
        return ['billing_type' => BillingType::class, 'is_active' => 'boolean'];
    }

    public function scopeOnSale(Builder $query): void
    {
        $query->where('is_active', true)->orderBy('position')->orderBy('price_pence');
    }

    /** @return list<string> */
    public function featureList(): array
    {
        return array_values(array_filter(array_map('trim', explode("\n", (string) $this->features))));
    }
}
