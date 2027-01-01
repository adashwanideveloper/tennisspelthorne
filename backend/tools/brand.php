<?php

/*
 * Makes every logo and icon of the website, the Admin Panel and the app from three files:
 *   resources/brand/logo.png   the logo, on a transparent background
 *   resources/brand/icon.png   the part of the logo that is still clear as a small app icon
 *   resources/brand/brand.json the names
 * Run it with: composer brand
 */

if (! extension_loaded('gd')) {
    exit('PHP needs its "gd" extension for this. Run: php tools/php-setup.php'.PHP_EOL);
}

$root = dirname(__DIR__);
$source = "{$root}/resources/brand";
$mobile = dirname($root).'/mobile';
$names = json_decode((string) file_get_contents("{$source}/brand.json"), true);

if (! isset($names['name'], $names['short_name'], $names['app_label'])) {
    exit('resources/brand/brand.json needs "name", "short_name" and "app_label".'.PHP_EOL);
}

$open = function (string $file) use ($source): GdImage {
    return @imagecreatefrompng("{$source}/{$file}") ?: exit("{$source}/{$file} is not a PNG picture.".PHP_EOL);
};

/** Puts a picture in the middle of a new one. $share is how much of the space it may fill. */
$place = function (GdImage $picture, int $width, int $height, float $share, bool $white): GdImage {
    $canvas = imagecreatetruecolor($width, $height);
    imagealphablending($canvas, false);
    imagefill($canvas, 0, 0, imagecolorallocatealpha($canvas, 255, 255, 255, $white ? 0 : 127));
    imagealphablending($canvas, true);
    imagesavealpha($canvas, true);
    $scale = min($width * $share / imagesx($picture), $height * $share / imagesy($picture));
    [$w, $h] = [(int) round(imagesx($picture) * $scale), (int) round(imagesy($picture) * $scale)];
    imagecopyresampled($canvas, $picture, intdiv($width - $w, 2), intdiv($height - $h, 2), 0, 0, $w, $h, imagesx($picture), imagesy($picture));

    return $canvas;
};

$save = function (GdImage $picture, string $file): void {
    is_dir(dirname($file)) || mkdir(dirname($file), 0755, true);
    imagepng($picture, $file, 9);
    echo $file.PHP_EOL;
};

$logo = $open('logo.png');
$icon = $open('icon.png');
$logoHeight = 320;
$logoWidth = (int) round($logoHeight * imagesx($logo) / imagesy($logo));

$save($place($logo, $logoWidth, $logoHeight, 1, false), "{$root}/public/brand/logo.png");
$save($place($icon, 248, (int) round(248 * imagesy($icon) / imagesx($icon)), 1, false), "{$root}/public/brand/mark.png");
$save($place($icon, 96, 96, 1, false), "{$root}/public/brand/favicon.png");
$save($place($icon, 180, 180, 0.88, true), "{$root}/public/brand/touch-icon.png");

// Some browsers always ask for favicon.ico. Such a file may simply contain a PNG.
ob_start();
imagepng($place($icon, 48, 48, 1, false), null, 9);
$png = ob_get_clean();
file_put_contents("{$root}/public/favicon.ico", pack('vvvCCCCvvVV', 0, 1, 1, 48, 48, 0, 0, 1, 32, strlen($png), 22).$png);

// On a live server only the backend folder exists.
if (is_dir("{$mobile}/assets")) {
    $save($place($logo, $logoWidth, $logoHeight, 1, false), "{$mobile}/assets/logo.png");
    $save($place($logo, 1024, 1024, 0.9, false), "{$mobile}/assets/splash.png");
    $save($place($icon, 1024, 1024, 0.88, true), "{$mobile}/assets/icon.png");
    // Android cuts its icons into a circle, so only the middle is always visible.
    $save($place($icon, 1024, 1024, 0.6, false), "{$mobile}/assets/adaptive-icon.png");
    $save($place($icon, 96, 96, 1, false), "{$mobile}/assets/favicon.png");
    file_put_contents("{$mobile}/brand.json", json_encode([...$names, 'logo_shape' => round($logoWidth / $logoHeight, 4)], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES).PHP_EOL);
}

echo PHP_EOL.'Done. For the Admin Panel and the app, also run "npm run build" in admin and make a new app build.'.PHP_EOL;
