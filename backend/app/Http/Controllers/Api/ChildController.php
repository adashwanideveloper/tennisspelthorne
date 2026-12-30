<?php

namespace App\Http\Controllers\Api;

use App\Http\Requests\PlayerRules;
use App\Http\Resources\PlayerResource;
use App\Models\Player;
use App\Services\Accounts;
use App\Services\PlayerPhotos;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rules\Password;

/** A parent's own children. Every lookup starts from the signed-in parent, so other families are out of reach. */
class ChildController
{
    public function index(Request $request): AnonymousResourceCollection
    {
        return PlayerResource::collection(
            $request->user()->guardian->players()->with('sport', 'location')->orderBy('id')->get()
        );
    }

    public function store(Request $request): PlayerResource
    {
        $guardian = $request->user()->guardian;
        $player = $guardian->players()->create([
            ...PlayerRules::validate($request, $guardian->id),
            'joined_on' => now(config('club.timezone'))->toDateString(),
        ]);

        return $this->resource($player);
    }

    public function show(Request $request, int $child): PlayerResource
    {
        return $this->resource($this->find($request, $child));
    }

    public function update(Request $request, int $child): PlayerResource
    {
        $player = $this->find($request, $child);
        $player->update(PlayerRules::validate($request, $player->guardian_id, $player));

        return $this->resource($player);
    }

    public function storePhoto(Request $request, int $child, PlayerPhotos $photos): PlayerResource
    {
        $player = $this->find($request, $child);
        $request->validate(['photo' => PlayerPhotos::RULES]);
        $photos->store($player, $request->file('photo'));

        return $this->resource($player);
    }

    public function destroyPhoto(Request $request, int $child, PlayerPhotos $photos): PlayerResource
    {
        $player = $this->find($request, $child);
        $photos->remove($player);

        return $this->resource($player);
    }

    public function enableLogin(Request $request, int $child, Accounts $accounts): PlayerResource
    {
        $player = $this->find($request, $child);
        $data = $request->validate(['password' => ['required', 'string', Password::min(8), 'max:200']]);
        $accounts->enablePlayerLogin($player, $data['password']);

        return $this->resource($player);
    }

    public function disableLogin(Request $request, int $child, Accounts $accounts): PlayerResource
    {
        $player = $this->find($request, $child);
        $accounts->disablePlayerLogin($player);

        return $this->resource($player);
    }

    private function find(Request $request, int $id): Player
    {
        return $request->user()->guardian->players()->findOrFail($id);
    }

    private function resource(Player $player): PlayerResource
    {
        return new PlayerResource($player->load('sport', 'location'));
    }
}
