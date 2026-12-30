<?php

namespace App\Mail;

use App\Models\ConsultationRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ConsultationConfirmationClientMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public ConsultationRequest $lead,
        public array $site
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Strategy Audit Brief Received ({$this->lead->reference_code}) — Nasir Digital Consultancy",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.consultation-client',
        );
    }
}
