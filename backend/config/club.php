<?php

// The name and logo live in resources/brand. After changing them, run: composer brand
$brand = json_decode(file_get_contents(__DIR__.'/../resources/brand/brand.json'), true);

return [

    'name' => $brand['name'],

    // Used to decide what "today" is when working out ages. Timestamps are stored in UTC.
    'timezone' => env('CLUB_TIMEZONE', 'Europe/London'),

    'currency' => env('CLUB_CURRENCY', 'GBP'),

    'codes' => [
        'expires_minutes' => 10,
        'max_attempts' => 5,
        'resend_seconds' => 60,
    ],

    'booking' => [
        // How far ahead families can look and book, and how far ahead dates are made for weekly classes.
        'days_ahead' => 21,
        'weeks_made' => 8,
        'offer_days' => 14,
        'reminder_hours' => 24,
    ],

    // How long a login lasts before the person has to log in again.
    'token_days' => ['app' => 180],
    'admin_token_hours' => 12,

    // Password of every seeded demo account. This repository is public, so set your own
    // value in .env before putting demo data on a server other people can reach.
    'demo_password' => env('DEMO_PASSWORD', 'password'),

    // The Admin login of the demo. It is never created in production: use php artisan admin:create there.
    'demo_admin' => [
        'email' => env('DEMO_ADMIN_EMAIL', 'dev.ashwanitiwari@gmail.com'),
        'password' => env('DEMO_ADMIN_PASSWORD', '123456789'),
    ],

];
