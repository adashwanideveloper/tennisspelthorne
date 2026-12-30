<?php

namespace App\Services;

use App\Models\Player;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Player photos are private. They are kept outside the public folder and only
 * reachable through a signed link that stops working after a few hours.
 */
class PlayerPhotos
{
    private const SIZE = 640;

    public const RULES = ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:8192', 'dimensions:max_width=8000,max_height=8000'];

    public function store(Player $player, UploadedFile $file): void
    {
        $path = 'player-photos/'.Str::uuid().'.jpg';
        Storage::disk('local')->put($path, $this->squareJpeg($file));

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

    /** Re-encoding also removes hidden data such as the GPS position where the photo was taken. */
    private function squareJpeg(UploadedFile $file): string
    {
        $image = @imagecreatefromstring($file->getContent());

        if ($image === false) {
            throw ValidationException::withMessages(['photo' => 'This photo could not be read. Please choose another one.']);
        }

        $orientation = function_exists('exif_read_data') ? (@exif_read_data($file->getRealPath())['Orientation'] ?? 1) : 1;
        $image = match ($orientation) {
            3 => imagerotate($image, 180, 0),
            6 => imagerotate($image, -90, 0),
            8 => imagerotate($image, 90, 0),
            default => $image,
        };

        $side = min(imagesx($image), imagesy($image));
        $square = imagecreatetruecolor(self::SIZE, self::SIZE);
        imagefill($square, 0, 0, imagecolorallocate($square, 255, 255, 255));
        imagecopyresampled($square, $image, 0, 0, intdiv(imagesx($image) - $side, 2), intdiv(imagesy($image) - $side, 2), self::SIZE, self::SIZE, $side, $side);

        ob_start();
        imagejpeg($square, null, 85);

        return ob_get_clean();
    }
}
