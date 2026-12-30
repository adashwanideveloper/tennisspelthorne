<?php

namespace App\Http\Controllers\Api;

use App\Enums\Role;
use App\Enums\Stage;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use App\Models\Offer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** What is new on the home screen, and the messages behind the bell. */
class OverviewController
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        $next = Booking::live()->whereNull('attendance')->whereHas('player', fn ($player) => $player->of($user))
            ->join('club_sessions', 'club_sessions.id', '=', 'bookings.club_session_id')->select('bookings.*')
            ->where('club_sessions.ends_at', '>', now())->orderBy('club_sessions.starts_at')->limit(3)
            ->with(BookingResource::WITH)->get();

        return response()->json(['data' => [
            'next' => BookingResource::collection($next),
            'unread' => $user->notices()->whereNull('read_at')->count(),
            'offers' => $user->role === Role::Player ? [] : Offer::whereHas('player', fn ($player) => $player->of($user)->where('stage', Stage::Offered))
                ->with('player')->latest('id')->get()->unique('player_id')->reject->hasExpired()
                ->map(fn (Offer $offer) => ['player_id' => $offer->player_id, 'name' => $offer->player->first_name, 'level' => $offer->level->label(), 'expires_on' => $offer->expires_on?->format('Y-m-d')])->values(),
        ]]);
    }

    public function notices(Request $request): JsonResponse
    {
        return response()->json(['data' => $request->user()->notices()->latest('id')->limit(50)->get(['id', 'kind', 'title', 'body', 'link', 'read_at', 'created_at'])]);
    }

    public function read(Request $request): JsonResponse
    {
        $request->user()->notices()->whereNull('read_at')->update(['read_at' => now()]);

        return response()->json(['message' => 'Marked as read.']);
    }
}
