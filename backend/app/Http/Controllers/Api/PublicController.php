<?php

namespace App\Http\Controllers\Api;

use App\Models\Location;
use App\Models\Page;
use App\Models\Player;
use App\Models\Setting;
use App\Models\Sport;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

/** What the app may read without a login. */
class PublicController
{
    /** The choices in the "Add child" form. */
    public function options(): JsonResponse
    {
        return response()->json(['data' => [
            'sports' => Sport::where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'locations' => Location::where('is_active', true)->orderBy('name')->get(['id', 'name', 'address']),
        ]]);
    }

    public function page(string $slug): JsonResponse
    {
        $page = Page::where('slug', $slug)->firstOrFail(['slug', 'title', 'body']);

        return response()->json(['data' => [
            ...$page->toArray(),
            ...($slug === 'contact' ? ['contact' => Setting::contact()] : []),
        ]]);
    }

    /** Only reachable through a signed link, see PlayerPhotos::url(). */
    public function photo(Player $player): Response
    {
        abort_unless($player->photo_path && Storage::disk('local')->exists($player->photo_path), 404);

        return Storage::disk('local')->response($player->photo_path, null, ['Cache-Control' => 'private, max-age=3600']);
    }
}
