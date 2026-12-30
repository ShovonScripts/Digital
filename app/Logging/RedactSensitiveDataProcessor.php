<?php

namespace App\Logging;

use Illuminate\Support\Str;
use Monolog\LogRecord;
use Monolog\Processor\ProcessorInterface;

class RedactSensitiveDataProcessor implements ProcessorInterface
{
    private const SENSITIVE_KEY_PATTERN = '/password|passwd|secret|token|authorization|cookie|set[-_]cookie|api[_-]?key|turnstile|credit|card|cvv|ssn/i';

    private const MAX_DEPTH = 6;

    private const MAX_STRING_LENGTH = 2000;

    public function __invoke(LogRecord $record): LogRecord
    {
        return $record->with(
            message: $this->scrubString($record->message),
            context: $this->redactArray($record->context),
            extra: $this->redactArray($record->extra),
        );
    }

    /**
     * @param  array<mixed>  $data
     * @return array<mixed>
     */
    private function redactArray(array $data, int $depth = 0): array
    {
        if ($depth >= self::MAX_DEPTH) {
            return ['_truncated' => 'max_depth'];
        }

        $sanitized = [];
        foreach ($data as $key => $value) {
            if (is_string($key) && preg_match(self::SENSITIVE_KEY_PATTERN, $key) === 1) {
                $sanitized[$key] = '[REDACTED]';

                continue;
            }

            if (is_array($value)) {
                $sanitized[$key] = $this->redactArray($value, $depth + 1);
            } elseif (is_string($value)) {
                $sanitized[$key] = $this->scrubString($value);
            } elseif ($value instanceof \Throwable) {
                $relativeFile = str_replace(
                    [base_path().DIRECTORY_SEPARATOR, '\\'],
                    ['', '/'],
                    $value->getFile()
                );
                $sanitized[$key] = [
                    'class' => $value::class,
                    'code' => $value->getCode(),
                    'message' => $this->scrubString($value->getMessage()),
                    'file' => $relativeFile.':'.$value->getLine(),
                ];
            } else {
                $sanitized[$key] = $value;
            }
        }

        return $sanitized;
    }

    private function scrubString(string $value): string
    {
        // Redact sensitive URL query parameter values (e.g. reset tokens or signed URLs)
        $scrubbed = preg_replace(
            '/([?&](?:token|key|secret|signature|api_key|password|access_token)=)[^&\s"\']+/i',
            '$1[REDACTED]',
            $value
        ) ?? $value;

        // Redact Bearer and Basic authorization credentials if inadvertently embedded in messages
        $scrubbed = preg_replace('/\bBearer\s+[A-Za-z0-9\-._~+\/=]+/i', 'Bearer [REDACTED]', $scrubbed) ?? $scrubbed;
        $scrubbed = preg_replace('/\bBasic\s+[A-Za-z0-9+\/=]+/i', 'Basic [REDACTED]', $scrubbed) ?? $scrubbed;

        // Redact password reset tokens embedded in URL path segments
        $scrubbed = preg_replace(
            '#(/reset-password/)[^/?&\s"\']+#i',
            '$1[REDACTED]',
            $scrubbed
        ) ?? $scrubbed;

        // Redact Telegram BotFather tokens (e.g. /bot123456:AAH.../sendMessage)
        $scrubbed = preg_replace(
            '/\bbot\d{6,15}:[A-Za-z0-9_-]{20,}/',
            'bot[REDACTED]',
            $scrubbed
        ) ?? $scrubbed;

        return Str::limit($scrubbed, self::MAX_STRING_LENGTH, '...[truncated]');
    }
}
