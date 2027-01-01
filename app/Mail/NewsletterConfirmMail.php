<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Crypt;

class NewsletterConfirmMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public int $tries = 3;

    public int $timeout = 30;

    private readonly string $encryptedConfirmToken;

    private readonly string $encryptedUnsubToken;

    /**
     * @param  array<string, string>  $site
     */
    public function __construct(
        public string $subscriberEmail,
        string $confirmToken,
        string $unsubscribeToken,
        public array $site
    ) {
        $this->encryptedConfirmToken = Crypt::encryptString($confirmToken);
        $this->encryptedUnsubToken = Crypt::encryptString($unsubscribeToken);
        $this->onQueue('emails');
        $this->afterCommit();
    }

    public function envelope(): Envelope
    {
        $shortName = $this->site['short_name'] ?? 'Nasir Digital Consultancy';

        return new Envelope(
            subject: "Confirm your briefings subscription — {$shortName}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.newsletter-confirm',
            with: [
                'confirmUrl' => url('/newsletter/confirm/'.Crypt::decryptString($this->encryptedConfirmToken)),
                'unsubscribeUrl' => url('/newsletter/unsubscribe/'.Crypt::decryptString($this->encryptedUnsubToken)),
                'site' => $this->site,
            ],
        );
    }
}
