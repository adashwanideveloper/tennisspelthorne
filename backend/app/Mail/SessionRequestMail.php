<?php

namespace App\Mail;

use App\Models\SessionRequest;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class SessionRequestMail extends Mailable
{
    public function __construct(public SessionRequest $entry, public bool $forClub) {}

    public function envelope(): Envelope
    {
        return $this->forClub
            ? new Envelope(subject: "Free session request from {$this->entry->name}", replyTo: [new Address($this->entry->email, $this->entry->name)])
            : new Envelope(subject: 'We have your free session request');
    }

    public function content(): Content
    {
        return new Content(view: 'mail.session-request', text: 'mail.session-request-text');
    }
}
