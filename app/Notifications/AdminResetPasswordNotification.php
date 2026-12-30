<?php

namespace App\Notifications;

use App\Models\SiteSetting;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;

class AdminResetPasswordNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $timeout = 30;

    private readonly string $encryptedToken;

    public function __construct(string $token)
    {
        // Encrypt reset token so plaintext tokens are never stored in jobs/failed_jobs payloads.
        $this->encryptedToken = Crypt::encryptString($token);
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

    public function failed(\Throwable $e): void
    {
        // Never log raw reset tokens or reset URLs.
        Log::error('mail.delivery_failed', [
            'notification' => 'admin_password_reset',
            'exception' => $e::class,
            'error' => $e->getMessage(),
        ]);
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $token = Crypt::decryptString($this->encryptedToken);

        $resetUrl = url(route('password.reset', [
            'token' => $token,
            'email' => $notifiable->getEmailForPasswordReset(),
        ], false));

        $expireMinutes = (int) config('auth.passwords.'.config('auth.defaults.passwords').'.expire', 60);
        $site = SiteSetting::getAllCached();

        $subject = trim((string) ($site['email_reset_subject'] ?? '')) ?: 'Reset Your NDC Command Desk Password';

        return (new MailMessage)
            ->subject($subject)
            ->view('emails.password-reset', [
                'user' => $notifiable,
                'resetUrl' => $resetUrl,
                'expireMinutes' => $expireMinutes,
                'site' => $site,
            ]);
    }
}
