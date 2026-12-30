<?php

namespace App\Mail;

use App\Models\ConsultationRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class ConsultationConfirmationClientMail extends Mailable implements ShouldBeUnique, ShouldQueue
{
    use Queueable, SerializesModels;

    public int $tries = 3;

    public int $timeout = 30;

    public int $uniqueFor = 300;

    public function __construct(
        public ConsultationRequest $lead,
        public array $site
    ) {
        $this->onQueue('emails');
        $this->afterCommit();
    }

    /**
     * @return list<int>
     */
    public function backoff(): array
    {
        return [15, 60, 180];
    }

    public function uniqueId(): string
    {
        return "consultation-client-{$this->lead->id}";
    }

    public function failed(\Throwable $e): void
    {
        Log::error('mail.delivery_failed', [
            'mailable' => 'consultation_client',
            'reference_code' => $this->lead->reference_code,
            'exception' => $e::class,
            'error' => $e->getMessage(),
        ]);
    }

    public function envelope(): Envelope
    {
        $template = $this->site['email_client_subject'] ?? 'Strategy Audit Brief Received ({{reference_code}}) — {{short_name}}';
        $subject = strtr($template, [
            '{{reference_code}}' => (string) $this->lead->reference_code,
            '{{short_name}}' => (string) ($this->site['short_name'] ?? 'Nasir Digital Consultancy'),
            '{{company_name}}' => (string) $this->lead->company_name,
        ]);

        return new Envelope(
            subject: $subject,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.consultation-client',
        );
    }
}
