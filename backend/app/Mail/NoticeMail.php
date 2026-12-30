<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/** One email for every message in the app, see App\Services\Notices. */
class NoticeMail extends Mailable
{
    /** @param array<string, string> $facts */
    public function __construct(public string $firstName, public string $heading, public string $body, public array $facts = []) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->heading);
    }

    public function content(): Content
    {
        return new Content(view: 'mail.notice', text: 'mail.notice-text');
    }
}
