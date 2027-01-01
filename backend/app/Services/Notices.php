<?php

namespace App\Services;

use App\Mail\NoticeMail;
use App\Models\Booking;
use App\Models\Player;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

/** Messages to families: kept in the app, shown on the phone and sent by email. */
class Notices
{
    /** The demo data writes notices without sending emails. */
    public bool $emails = true;

    public function __construct(private Push $push) {}

    /**
     * @param  array<string, string>  $facts  shown as a small table in the email
     * @param  array{0: string, 1: string}|null  $button  its text and web address, in the email
     */
    public function send(User $user, string $kind, string $title, string $body, ?string $link = null, array $facts = [], ?array $button = null): void
    {
        DB::afterCommit(function () use ($user, $kind, $title, $body, $link, $facts, $button) {
            $user->notices()->create(['kind' => $kind, 'title' => $title, 'body' => $body, 'link' => $link]);

            // People from an import know nothing about their account before they are invited.
            $isUnaware = $user->import_id && ! $user->invited_at && ! $user->last_login_at;
            if (! $this->emails || $isUnaware) {
                return;
            }
            defer(fn () => rescue(fn () => $this->push->send([$user->id], $title, $body, $link)), always: true);

            if ($user->email) {
                // Who booked or joined on the website has an account without a password.
                $inApp = $user->password === null && $user->last_login_at === null ? 'new' : 'known';
                // After the answer has gone to the app, and a mail server that is down never breaks a booking.
                defer(fn () => rescue(fn () => Mail::to($user->email)->send(new NoticeMail($user->first_name, $title, $body, $facts, $button, $inApp))), always: true);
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
