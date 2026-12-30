<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Requests\PersonRules;
use App\Http\Resources\CoachResource;
use App\Models\Coach;
use App\Services\Accounts;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

/** Coaches and their login for the app. */
class CoachController
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate(['status' => ['nullable', 'in:active,inactive'], 'per_page' => ['nullable', 'integer', 'between:1,100']]);

        $coaches = Coach::with('user')
            ->search($request->query('search'))
            ->when($request->query('status'), fn ($query, $status) => $query->whereHas('user', fn ($user) => $user->where('is_active', $status === 'active')))
            ->orderBy('id')
            ->paginate($request->integer('per_page', 20));

        return CoachResource::collection($coaches);
    }

    public function show(Coach $coach): CoachResource
    {
        return new CoachResource($coach->load('user'));
    }

    public function store(Request $request, Accounts $accounts): CoachResource
    {
        [$user, $details] = $this->validated($request);

        $coach = $accounts->addCoach($user, $details);
        if ($request->boolean('send_invite')) {
            $accounts->invite($coach->user);
        }

        return new CoachResource($coach);
    }

    public function update(Request $request, Coach $coach, Accounts $accounts): CoachResource
    {
        [$user, $details] = $this->validated($request, $coach);

        DB::transaction(function () use ($coach, $user, $details) {
            $coach->user->update($user);
            $coach->update($details);
        });
        if ($request->boolean('send_invite')) {
            $accounts->invite($coach->user);
        }

        return new CoachResource($coach);
    }

    public function updateStatus(Request $request, Coach $coach, Accounts $accounts): CoachResource
    {
        $data = $request->validate(['is_active' => ['required', 'boolean']]);
        $accounts->setActive($coach->user, $data['is_active']);

        return new CoachResource($coach);
    }

    /** @return array{0: array, 1: array} */
    private function validated(Request $request, ?Coach $coach = null): array
    {
        PersonRules::prepare($request);
        $data = $request->validate([
            ...PersonRules::rules($coach?->user),
            'qualification' => ['nullable', 'string', 'max:120'],
            'bio' => ['nullable', 'string', 'max:1000'],
        ], PersonRules::messages());

        return [Arr::only($data, ['first_name', 'last_name', 'email', 'mobile']), Arr::only($data, ['qualification', 'bio'])];
    }
}
