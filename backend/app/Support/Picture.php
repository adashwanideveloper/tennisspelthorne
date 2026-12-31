<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;

class Picture
{
    public const RULES = ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:8192', 'dimensions:max_width=8000,max_height=8000'];

    /** The middle of the picture in this size, as JPEG. Re-encoding also removes hidden data such as the GPS position where it was taken. */
    public static function crop(UploadedFile $file, int $width, int $height, string $field = 'photo'): string
    {
        $image = @imagecreatefromstring($file->getContent());

        if ($image === false) {
            throw ValidationException::withMessages([$field => 'This picture could not be read. Please choose another one.']);
        }

        $orientation = function_exists('exif_read_data') ? (@exif_read_data($file->getRealPath())['Orientation'] ?? 1) : 1;
        $image = match ($orientation) {
            3 => imagerotate($image, 180, 0),
            6 => imagerotate($image, -90, 0),
            8 => imagerotate($image, 90, 0),
            default => $image,
        };

        $scale = min(imagesx($image) / $width, imagesy($image) / $height);
        [$partWidth, $partHeight] = [(int) floor($width * $scale), (int) floor($height * $scale)];
        $picture = imagecreatetruecolor($width, $height);
        imagefill($picture, 0, 0, imagecolorallocate($picture, 255, 255, 255));
        imagecopyresampled($picture, $image, 0, 0, intdiv(imagesx($image) - $partWidth, 2), intdiv(imagesy($image) - $partHeight, 2), $width, $height, $partWidth, $partHeight);

        ob_start();
        imagejpeg($picture, null, 85);

        return ob_get_clean();
    }
}
