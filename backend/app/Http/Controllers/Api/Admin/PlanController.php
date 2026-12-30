<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\BillingType;
use App\Models\MembershipPlan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Plans are switched off rather than deleted, so members keep the plan they bought. */
class PlanController
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => MembershipPlan::orderByDesc('is_active')->orderBy('position')->orderBy('price_pence')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        return response()->json(['data' => MembershipPlan::create($this->validated($request))], 201);
    }

    public function update(Request $request, MembershipPlan $plan): JsonResponse
    {
        $plan->update($this->validated($request, $plan));

        return response()->json(['data' => $plan]);
    }

    public function updateStatus(Request $request, MembershipPlan $plan): JsonResponse
    {
        $plan->update($request->validate(['is_active' => ['required', 'boolean']]));

        return response()->json(['data' => $plan]);
    }

    private function validated(Request $request, ?MembershipPlan $plan = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:120', Rule::unique('membership_plans')->ignore($plan?->id)],
            'description' => ['nullable', 'string', 'max:1000'],
            'features' => ['nullable', 'string', 'max:2000'],
            'price_pence' => ['required', 'integer', 'between:0,10000000'],
            'billing_type' => ['required', Rule::enum(BillingType::class)],
            'validity_count' => ['required', 'integer', 'between:1,366'],
            'validity_unit' => ['required', Rule::in(MembershipPlan::VALIDITY_UNITS)],
            'session_limit' => ['nullable', 'integer', 'between:1,1000'],
        ], ['name.unique' => 'There is already a plan with this name.'], [
            'price_pence' => 'price', 'validity_count' => 'validity', 'validity_unit' => 'validity unit', 'session_limit' => 'session limit',
        ]);
    }
}
