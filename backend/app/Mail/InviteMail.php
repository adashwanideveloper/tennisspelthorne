<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class InviteMail extends Mailable
{
    public function __construct(public string $firstName) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Your '.config('club.name').' account is ready');
    }

    public function content(): Content
    {
        return new Content(view: 'mail.invite', text: 'mail.invite-text');
    }
}
