<?php

namespace App\Services;

use App\Models\Player;
use App\Support\Picture;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;

/**
 * Player photos are private. They are kept outside the public folder and only
 * reachable through a signed link that stops working after a few hours.
 */
class PlayerPhotos
{
    private const SIZE = 640;

    public const RULES = Picture::RULES;

    public function store(Player $player, UploadedFile $file): void
    {
        $path = 'player-photos/'.Str::uuid().'.jpg';
        Storage::disk('local')->put($path, Picture::crop($file, self::SIZE, self::SIZE));

        $previous = $player->photo_path;
        $player->update(['photo_path' => $path]);

        if ($previous) {
            Storage::disk('local')->delete($previous);
        }
    }

    public function remove(Player $player): void
    {
        if ($player->photo_path) {
            Storage::disk('local')->delete($player->photo_path);
            $player->update(['photo_path' => null]);
        }
    }

    /**
     * Returned without a host, so it works from localhost, a phone on the same
     * WiFi or a tunnel. Clients add the server address they already use.
     */
    public static function url(Player $player): ?string
    {
        if (! $player->photo_path) {
            return null;
        }

        // Rounded to the hour so the link stays the same between requests and the image can be cached.
        return URL::temporarySignedRoute('players.photo', now()->startOfHour()->addHours(6), [
            'player' => $player->id,
            'v' => substr(md5($player->photo_path), 0, 8),
        ], absolute: false);
    }
}
