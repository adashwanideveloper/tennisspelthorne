<?php

use App\Services\Reminders;
use App\Services\Timetable;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

/*
 * The server runs `php artisan schedule:run` every minute, or `php artisan schedule:work` while developing.
 */

Artisan::command('club:hourly', function (Timetable $timetable, Reminders $reminders) {
    $timetable->keepFilled();
    $this->info('Reminders sent: '.$reminders->send());
})->purpose('Add new dates for weekly classes and remind families of tomorrow\'s sessions');

Schedule::command('club:hourly')->hourly()->withoutOverlapping();
