<?php

namespace App\Services;

use App\Models\Booking;

/** Tells families about a session the day before. */
class Reminders
{
    public function __construct(private Notices $notices) {}

    public function send(): int
    {
        $hours = config('club.booking.reminder_hours');

        $due = Booking::live()->whereNull('reminded_at')->whereNull('attendance')
            ->whereHas('session', fn ($session) => $session->goingAhead()->upcoming()->where('starts_at', '<=', now()->addHours($hours)))
            ->with('session.programme', 'session.location', 'session.coach.user', 'player.guardian.user')->get();

        return $due->filter(function (Booking $booking) use ($hours) {
            // Someone who booked an hour ago has just had the confirmation.
            $needed = $booking->created_at->lt($booking->session->starts_at->copy()->subHours($hours)) || $booking->is_weekly;

            // Whoever sets the time sends it, so two runs at once do not remind twice.
            if (! Booking::whereKey($booking->id)->whereNull('reminded_at')->update(['reminded_at' => now()]) || ! $needed) {
                return false;
            }

            $this->notices->booking($booking, 'reminder', "Reminder: {$booking->player->first_name} plays soon", 'See you on '.$booking->session->when().'. Please bring water and sports shoes.');

            return true;
        })->count();
    }
}
