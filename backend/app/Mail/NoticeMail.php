<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/** One email for every message in the app, see App\Services\Notices. */
class NoticeMail extends Mailable
{
    /**
     * @param  array<string, string>  $facts
     * @param  array{0: string, 1: string}|null  $button
     * @param  'known'|'new'|null  $inApp  how the email sends people to the app: 'new' also says how to log in for the first time, null leaves it out
     */
    public function __construct(public string $firstName, public string $heading, public string $body, public array $facts = [], public ?array $button = null, public ?string $inApp = 'known') {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->heading);
    }

    public function content(): Content
    {
        return new Content(view: 'mail.notice', text: 'mail.notice-text');
    }
}
