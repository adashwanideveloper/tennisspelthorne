<?php

use App\Services\MemberImport;
use App\Services\Memberships;
use App\Services\Reminders;
use App\Services\Timetable;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schedule;

/*
 * The server runs `php artisan schedule:run` every minute, or `php artisan schedule:work` while developing.
 */

Artisan::command('club:hourly', function (Timetable $timetable, Reminders $reminders, Memberships $memberships, MemberImport $imports) {
    $timetable->keepFilled();
    $memberships->daily();
    $imports->tidy();
    $this->info('Reminders sent: '.$reminders->send());
    // php artisan club:check reads this to see that the cron job works.
    Cache::forever('club.hourly', now()->toIso8601String());
})->purpose('Add new dates for weekly classes, remind families of sessions and renewals, and end memberships that ran out');

Schedule::command('club:hourly')->hourly()->withoutOverlapping();

// At night, and never on a laptop.
if ($time = ['monthly' => '15 3 1 * *', 'weekly' => '15 3 * * 1', 'daily' => '15 3 * * *'][config('club.backup.every')] ?? null) {
    Schedule::command('backup:make')->cron($time)->timezone(config('club.timezone'))->environments(['production', 'staging'])->withoutOverlapping();
}
