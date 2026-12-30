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

class ConsultationReceivedAdminMail extends Mailable implements ShouldBeUnique, ShouldQueue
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
        return "consultation-admin-{$this->lead->id}";
    }

    public function failed(\Throwable $e): void
    {
        Log::error('mail.delivery_failed', [
            'mailable' => 'consultation_admin',
            'reference_code' => $this->lead->reference_code,
            'exception' => $e::class,
            'error' => $e->getMessage(),
        ]);
    }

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
