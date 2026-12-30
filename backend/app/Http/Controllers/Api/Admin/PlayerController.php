<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\Stage;
use App\Http\Requests\PlayerRules;
use App\Http\Resources\AdminPlayerResource;
use App\Models\Offer;
use App\Models\Player;
use App\Services\Accounts;
use App\Services\Assessments;
use App\Services\Bookings;
use App\Services\Journey;
use App\Services\PlayerPhotos;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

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
            'stage' => ['nullable', Rule::enum(Stage::class)],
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
            ->when($filters['stage'] ?? null, fn ($query, $stage) => $query->where('stage', $stage))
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

    public function updateStatus(Request $request, Player $player, Accounts $accounts): AdminPlayerResource
    {
        $data = $request->validate(['is_active' => ['required', 'boolean']]);
        $accounts->setPlayerActive($player, $data['is_active']);

        return $this->resource($player);
    }

    /** The way from trial to membership, with the files of the assessment. */
    public function journey(Player $player, Journey $journey): JsonResponse
    {
        return response()->json(['data' => $journey->of($player, forClub: true)]);
    }

    /** For people who are members already, for example from the old system, or who stop being one. */
    public function updateStage(Request $request, Player $player, Bookings $bookings): AdminPlayerResource
    {
        $data = $request->validate(['stage' => ['required', 'in:member,registered']]);
        $player->update($data);
        $bookings->syncStage($player);

        return $this->resource($player);
    }

    public function allowTrial(Player $player, Assessments $assessments): AdminPlayerResource
    {
        $assessments->allowAnotherTrial($player);

        return $this->resource($player);
    }

    public function updateOffer(Request $request, Player $player, Offer $offer): JsonResponse
    {
        abort_unless($offer->player_id === $player->id, 404);
        $offer->update($request->validate(['expires_on' => ['required', 'date_format:Y-m-d', 'after_or_equal:today']], ['expires_on.after_or_equal' => 'Please choose today or a later date.'], ['expires_on' => 'date']));

        return response()->json(['data' => $offer]);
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
