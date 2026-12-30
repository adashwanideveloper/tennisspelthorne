<?php

/**
 * Prepares php.ini for this project. Needs nothing but PHP itself, so it works before Composer does:
 *
 *     php tools/php-setup.php
 */
$needed = ['curl', 'fileinfo', 'gd', 'mbstring', 'openssl', 'pdo_mysql', 'pdo_sqlite', 'sqlite3', 'zip'];
$settings = ['upload_max_filesize' => '50M', 'post_max_size' => '55M'];

echo 'PHP '.PHP_VERSION.' in '.PHP_BINARY.PHP_EOL;

if (PHP_VERSION_ID < 80600) {
    exit('This project needs PHP 8.6 or newer. Install it, put its folder first in Path and open a new terminal.'.PHP_EOL);
}

$folder = dirname(PHP_BINARY);
$ini = php_ini_loaded_file() ?: $folder.DIRECTORY_SEPARATOR.'php.ini';

if (! is_file($ini)) {
    $template = $folder.DIRECTORY_SEPARATOR.'php.ini-development';

    if (! is_file($template) || ! @copy($template, $ini)) {
        exit("Could not create {$ini}. Open the terminal as administrator and try again.".PHP_EOL);
    }

    echo "Created {$ini}".PHP_EOL;
}

$old = $text = file_get_contents($ini);

$set = function (string $name, string $value) use (&$text): void {
    $line = "{$name} = {$value}";
    $text = preg_replace_callback('/^[ \t]*'.preg_quote($name, '/').'[ \t]*=.*$/m', fn () => $line, $text, 1, $found);

    if (! $found) {
        $text = rtrim($text)."\n{$line}\n";
    }
};

// PHP looks for extensions in C:\php\ext unless it is told otherwise.
$extensions = $folder.DIRECTORY_SEPARATOR.'ext';

if (PHP_OS_FAMILY === 'Windows' && is_dir($extensions)) {
    $set('extension_dir', '"'.$extensions.'"');
}

foreach ($settings as $name => $value) {
    if (ini_parse_quantity((string) ini_get($name)) < ini_parse_quantity($value)) {
        $set($name, $value);
    }
}

foreach ($needed as $extension) {
    if (extension_loaded($extension)) {
        continue;
    }

    $pattern = '/^[ \t]*;?[ \t]*extension[ \t]*=[ \t]*"?(?:php_)?'.$extension.'(?:\.dll)?"?[ \t]*(?=\r?$)/m';
    $text = preg_replace($pattern, "extension={$extension}", $text, 1, $found);

    if (! $found) {
        $text = rtrim($text)."\nextension={$extension}\n";
    }

    echo "Switched on {$extension}".PHP_EOL;
}

if ($text === $old) {
    exit("{$ini} is already right.".PHP_EOL);
}

copy($ini, $ini.'.backup');

if (@file_put_contents($ini, $text) === false) {
    exit("Could not write {$ini}. Open the terminal as administrator and try again.".PHP_EOL);
}

echo "Saved {$ini} (the old one is {$ini}.backup)".PHP_EOL;
