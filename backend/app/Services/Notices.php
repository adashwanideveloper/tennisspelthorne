<?php

namespace App\Services;

use App\Mail\NoticeMail;
use App\Models\Booking;
use App\Models\Player;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

/** Messages to families: kept in the app and sent by email. */
class Notices
{
    /** The demo data writes notices without sending emails. */
    public bool $emails = true;

    /** @param array<string, string> $facts shown as a small table in the email */
    public function send(User $user, string $kind, string $title, string $body, ?string $link = null, array $facts = []): void
    {
        DB::afterCommit(function () use ($user, $kind, $title, $body, $link, $facts) {
            $user->notices()->create(['kind' => $kind, 'title' => $title, 'body' => $body, 'link' => $link]);

            if ($this->emails && $user->email) {
                // After the answer has gone to the app, and a mail server that is down never breaks a booking.
                defer(fn () => rescue(fn () => Mail::to($user->email)->send(new NoticeMail($user->first_name, $title, $body, $facts))), always: true);
            }
        });
    }

    public function parentOf(Player $player): User
    {
        return $player->loadMissing('guardian.user')->guardian->user;
    }

    public function booking(Booking $booking, string $kind, string $title, string $body): void
    {
        $session = $booking->session->loadMissing('programme', 'location', 'coach.user');

        $this->send($this->parentOf($booking->player), $kind, $title, $body, "/booking/{$booking->id}", array_filter([
            $session->programme->isTrial() ? 'Trial Booking ID' : 'Booking ID' => $booking->code,
            'Player' => $booking->player->name,
            'Session' => $session->programme->name,
            'When' => $session->when(),
            'Where' => implode(', ', array_filter([$session->location->name, $session->location->address])),
            'Coach' => $session->coach?->user->name,
        ]));
    }
}
