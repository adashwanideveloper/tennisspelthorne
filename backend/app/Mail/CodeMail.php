<?php

namespace App\Mail;

use App\Enums\CodePurpose;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class CodeMail extends Mailable
{
    public function __construct(
        public string $code,
        public CodePurpose $purpose,
        public string $firstName,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: "{$this->code} is your ".config('club.name').' code');
    }

    public function content(): Content
    {
        return new Content(view: 'mail.code', text: 'mail.code-text', with: [
            'reason' => match ($this->purpose) {
                CodePurpose::Register => 'Enter this code in the app to finish setting up your account.',
                CodePurpose::ResetPassword => 'Enter this code in the app to choose a new password.',
                CodePurpose::ChangeEmail => 'Enter this code in the app to confirm your new email address.',
                CodePurpose::Login => 'Enter this code in the app to log in.',
                CodePurpose::Booking => 'Enter this code on our website to book for your family.',
            },
            'minutes' => config('club.codes.expires_minutes'),
        ]);
    }
}
