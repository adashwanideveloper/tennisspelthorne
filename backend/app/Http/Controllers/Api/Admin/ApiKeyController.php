<?php

namespace App\Http\Controllers\Api\Admin;

use App\Models\ApiKey;
use App\Models\MembershipPlan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/** Keys that let other websites use the forms. A key is shown once, when it is made. */
class ApiKeyController
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => [
            'keys' => ApiKey::orderByRaw('revoked_at is not null')->orderBy('id')->get(),
            // The pages to link to, and the addresses for the code.
            'links' => [
                ['name' => 'Book a free session', 'form' => 'booking', 'url' => route('site.book')],
                ['name' => 'Ask for a free session', 'form' => 'enquiry', 'url' => route('site.coaching').'#free-session'],
                ['name' => 'Membership', 'form' => 'membership', 'url' => route('site.membership')],
            ],
            'plans' => MembershipPlan::onSale()->get(['name', 'slug']),
            'server' => url('/'),
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        $key = new ApiKey($this->validated($request));
        $value = $key->renew();

        return response()->json(['data' => [...$key->refresh()->toArray(), 'key' => $value]], 201);
    }

    public function update(Request $request, ApiKey $key): JsonResponse
    {
        $key->update($this->validated($request));

        return response()->json(['data' => $key]);
    }

    /** The old key stops working at once. */
    public function renew(ApiKey $key): JsonResponse
    {
        $value = $key->renew();

        return response()->json(['data' => [...$key->toArray(), 'key' => $value]]);
    }

    public function revoke(ApiKey $key): JsonResponse
    {
        $key->update(['revoked_at' => $key->revoked_at ?? now()]);

        return response()->json(['data' => $key]);
    }

    private function validated(Request $request): array
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:80'], 'websites' => ['nullable', 'string', 'max:1000']]);

        $data['websites'] = collect(preg_split('/[\s,]+/', trim($data['websites'] ?? ''), -1, PREG_SPLIT_NO_EMPTY))->map(function (string $website) {
            $parts = parse_url(preg_match('#^https?://#i', $website) ? $website : "https://{$website}");
            if (! isset($parts['host']) || ! preg_match('/^[a-z0-9.-]+$/i', $parts['host']) || (! str_contains($parts['host'], '.') && $parts['host'] !== 'localhost')) {
                throw ValidationException::withMessages(['websites' => "\"{$website}\" is not a website address, for example https://www.example.com."]);
            }

            return mb_strtolower("{$parts['scheme']}://{$parts['host']}".(isset($parts['port']) ? ":{$parts['port']}" : ''));
        })->unique()->implode("\n") ?: null;

        return $data;
    }
}
