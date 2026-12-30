<?php

namespace App\Mail;

use App\Models\ConsultationRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ConsultationReceivedAdminMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public ConsultationRequest $lead,
        public array $site
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "[NDC Lead {$this->lead->reference_code}] {$this->lead->company_name} — Strategy Audit Brief",
            replyTo: [$this->lead->email],
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.consultation-admin',
        );
    }
}
