<?php

use App\Services\Memberships;
use App\Services\Reminders;
use App\Services\Timetable;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

/*
 * The server runs `php artisan schedule:run` every minute, or `php artisan schedule:work` while developing.
 */

Artisan::command('club:hourly', function (Timetable $timetable, Reminders $reminders, Memberships $memberships) {
    $timetable->keepFilled();
    $memberships->daily();
    $this->info('Reminders sent: '.$reminders->send());
})->purpose('Add new dates for weekly classes, remind families of sessions and renewals, and end memberships that ran out');

Schedule::command('club:hourly')->hourly()->withoutOverlapping();
