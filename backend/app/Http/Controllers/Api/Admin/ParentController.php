<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Requests\PersonRules;
use App\Http\Resources\ParentResource;
use App\Models\Guardian;
use App\Services\AccountDeletion;
use App\Services\Accounts;
use App\Support\Phone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class ParentController
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate(['status' => ['nullable', 'in:active,inactive,unverified'], 'per_page' => ['nullable', 'integer', 'between:1,100']]);

        $parents = Guardian::with('user')->withCount('players')
            ->search($request->query('search'))
            ->when($request->query('status'), fn ($query, $status) => $query->whereHas('user', fn ($user) => match ($status) {
                'active' => $user->where('is_active', true)->whereNotNull('email_verified_at'),
                'inactive' => $user->where('is_active', false),
                'unverified' => $user->where('is_active', true)->whereNull('email_verified_at'),
            }))
            ->latest()->latest('id')
            ->paginate($request->integer('per_page', 20));

        return ParentResource::collection($parents);
    }

    public function show(Guardian $parent): ParentResource
    {
        return $this->resource($parent);
    }

    public function store(Request $request, Accounts $accounts): ParentResource
    {
        [$user, $details] = $this->validated($request);

        return $this->resource($accounts->addParent($user, $details, $request->boolean('send_invite')));
    }

    public function update(Request $request, Guardian $parent): ParentResource
    {
        [$user, $details] = $this->validated($request, $parent);

        DB::transaction(function () use ($parent, $user, $details) {
            // A different address has to be verified again before the next login.
            if ($user['email'] !== $parent->user->email) {
                $user['email_verified_at'] = null;
            }

            $parent->user->update($user);
            $parent->update($details);
        });

        return $this->resource($parent);
    }

    public function updateStatus(Request $request, Guardian $parent, Accounts $accounts): ParentResource
    {
        $data = $request->validate(['is_active' => ['required', 'boolean']]);
        $accounts->setActive($parent->user, $data['is_active']);

        return $this->resource($parent);
    }

    /** For a family that asks the club by email. */
    public function destroy(Guardian $parent, AccountDeletion $deletion): JsonResponse
    {
        $deletion->delete($parent->user);

        return response()->json(['message' => 'Deleted.']);
    }

    /** @return array{0: array, 1: array} */
    private function validated(Request $request, ?Guardian $parent = null): array
    {
        PersonRules::prepare($request);
        $data = $request->validate([
            ...PersonRules::rules($parent?->user),
            ...PersonRules::addressRules(),
            'notes' => ['nullable', 'string', 'max:2000'],
        ], PersonRules::messages());

        $details = Arr::except($data, ['first_name', 'last_name', 'email', 'mobile']);
        if (array_key_exists('telephone', $details)) {
            $details['telephone'] = Phone::normalise($details['telephone']);
        }

        return [Arr::only($data, ['first_name', 'last_name', 'email', 'mobile']), $details];
    }

    private function resource(Guardian $parent): ParentResource
    {
        return new ParentResource($parent->load(['user', 'players' => fn ($query) => $query->with('sport', 'location')->orderBy('id')])->loadCount('players'));
    }
}
