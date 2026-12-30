<?php

namespace App\Mail;

use App\Models\Order;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class OrderMail extends Mailable
{
    public function __construct(public Order $order, public bool $forClub) {}

    public function envelope(): Envelope
    {
        return $this->forClub
            ? new Envelope(subject: "New membership: {$this->order->plan_name}, {$this->order->name}", replyTo: [new Address($this->order->email, $this->order->contact_name)])
            : new Envelope(subject: "Your membership: {$this->order->plan_name}");
    }

    public function content(): Content
    {
        return new Content(view: 'mail.order', text: 'mail.order-text');
    }
}
