<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Requests\PlayerRules;
use App\Http\Resources\AdminPlayerResource;
use App\Models\Player;
use App\Services\PlayerPhotos;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PlayerController
{
    private const EXTRA_RULES = [
        'school_year' => ['nullable', 'string', 'max:40'],
        'legacy_membership_number' => ['nullable', 'string', 'max:60'],
        'notes' => ['nullable', 'string', 'max:2000'],
    ];

    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'status' => ['nullable', 'in:active,inactive'],
            'location_id' => ['nullable', 'integer'],
            'sport_id' => ['nullable', 'integer'],
            'age_min' => ['nullable', 'integer', 'between:0,120'],
            'age_max' => ['nullable', 'integer', 'between:0,120'],
            'per_page' => ['nullable', 'integer', 'between:1,100'],
        ]);
        $today = now(config('club.timezone'));

        $players = Player::with('sport', 'location', 'guardian.user')
            ->search($request->query('search'))
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('is_active', $status === 'active'))
            ->when($filters['location_id'] ?? null, fn ($query, $id) => $query->where('location_id', $id))
            ->when($filters['sport_id'] ?? null, fn ($query, $id) => $query->where('sport_id', $id))
            ->when(isset($filters['age_min']), fn ($query) => $query->whereDate('date_of_birth', '<=', $today->copy()->subYearsNoOverflow((int) $filters['age_min'])))
            ->when(isset($filters['age_max']), fn ($query) => $query->whereDate('date_of_birth', '>', $today->copy()->subYearsNoOverflow((int) $filters['age_max'] + 1)))
            ->latest()->latest('id')
            ->paginate($request->integer('per_page', 20));

        return AdminPlayerResource::collection($players);
    }

    public function show(Player $player): AdminPlayerResource
    {
        return $this->resource($player);
    }

    public function store(Request $request): AdminPlayerResource
    {
        $parent = $request->validate(['parent_id' => ['required', 'integer', 'exists:guardians,id']], [], ['parent_id' => 'parent'])['parent_id'];

        return $this->resource(Player::create([
            ...PlayerRules::validate($request, $parent, extra: self::EXTRA_RULES),
            'guardian_id' => $parent,
            'joined_on' => now(config('club.timezone'))->toDateString(),
        ]));
    }

    public function update(Request $request, Player $player): AdminPlayerResource
    {
        $player->update(PlayerRules::validate($request, $player->guardian_id, $player, self::EXTRA_RULES));

        return $this->resource($player);
    }

    public function updateStatus(Request $request, Player $player): AdminPlayerResource
    {
        $data = $request->validate(['is_active' => ['required', 'boolean']]);
        $player->update($data);

        if (! $data['is_active']) {
            $player->user?->tokens()->delete();
        }

        return $this->resource($player);
    }

    public function storePhoto(Request $request, Player $player, PlayerPhotos $photos): AdminPlayerResource
    {
        $request->validate(['photo' => PlayerPhotos::RULES]);
        $photos->store($player, $request->file('photo'));

        return $this->resource($player);
    }

    private function resource(Player $player): AdminPlayerResource
    {
        return new AdminPlayerResource($player->load('sport', 'location', 'guardian.user'));
    }
}
