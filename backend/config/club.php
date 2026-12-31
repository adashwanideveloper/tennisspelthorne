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

    'membership' => [
        // From when a plan that does not renew by itself is shown as "Renewal due", and the family is reminded.
        'due_days' => 7,
        // How long a member keeps the places in classes when a payment is late.
        'grace_days' => 7,
        // "One full calendar month's notice", see the refund policy. 0 = a membership ends with the paid period.
        'notice_months' => 1,
    ],

    'backup' => [
        // monthly, weekly or daily. Anything else = no backups by this server.
        'every' => env('BACKUP_EVERY', 'monthly'),
        'keep' => (int) env('BACKUP_KEEP', 6),
        'path' => env('BACKUP_PATH') ?: storage_path('backups'),
        'password' => env('BACKUP_PASSWORD'),
    ],

    // Where the app may be opened again after a payment or a login in the browser.
    'app_links' => ['spelthornetennis://', ...(env('APP_ENV') === 'production' ? [] : ['exp://', 'http://localhost:8081/'])],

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
