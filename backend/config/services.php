<?php

return [

    // Keys from the Stripe Dashboard. Without them, the website still takes orders and the club arranges payment itself.
    'stripe' => [
        'secret' => env('STRIPE_SECRET'),
        'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
        // Without keys, a pretend payment page shows how paying works. No money moves, so it is never used in production.
        'demo' => env('APP_ENV') !== 'production' && env('PAYMENTS_DEMO', env('APP_ENV') === 'local'),
    ],

    // Push notifications go through Expo's free service. EXPO_ACCESS_TOKEN is only needed when "Enhanced security" is on at expo.dev.
    'expo' => [
        'push' => env('EXPO_PUSH', true),
        'token' => env('EXPO_ACCESS_TOKEN'),
    ],

    // Login with Google: a "Web application" client from console.cloud.google.com.
    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
    ],

    // Sign in with Apple: the bundle identifier of the iPhone app.
    'apple' => [
        'client_id' => env('APPLE_CLIENT_ID'),
    ],

    // Codes by text message, through Twilio. "log" writes them to the log file, for testing.
    'sms' => [
        'driver' => env('SMS_DRIVER'),
        'sid' => env('TWILIO_SID'),
        'token' => env('TWILIO_TOKEN'),
        'from' => env('TWILIO_FROM'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

];
