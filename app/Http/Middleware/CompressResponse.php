<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CompressResponse
{
    private const MIN_BYTES = 1024;

    private const COMPRESSIBLE_PREFIXES = [
        'text/html',
        'text/plain',
        'text/css',
        'text/xml',
        'text/javascript',
        'application/javascript',
        'application/x-javascript',
        'application/json',
        'application/ld+json',
        'application/xml',
        'application/rss+xml',
        'application/manifest+json',
        'image/svg+xml',
    ];

    private const EXCLUDED_PATHS = [
        'admin/login',
        'admin/forgot-password',
        'admin/reset-password',
        'admin/reset-password/*',
        'p/*',
        'preview/*',
        'newsletter/*',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if (! $this->shouldCompress($request, $response)) {
            return $response;
        }

        $body = $response->getContent();
        if (! is_string($body) || strlen($body) < self::MIN_BYTES) {
            return $response;
        }

        $acceptEncoding = (string) $request->headers->get('Accept-Encoding', '');
        $encoded = null;
        $encoding = null;

        if (function_exists('brotli_compress') && $this->acceptsEncoding($acceptEncoding, 'br')) {
            $candidate = @brotli_compress($body, 5, defined('BROTLI_TEXT') ? BROTLI_TEXT : 1);
            if (is_string($candidate) && $candidate !== '' && strlen($candidate) < strlen($body)) {
                $encoded = $candidate;
                $encoding = 'br';
            }
        }

        if ($encoded === null && function_exists('gzencode') && $this->acceptsEncoding($acceptEncoding, 'gzip')) {
            $candidate = @gzencode($body, 6);
            if (is_string($candidate) && $candidate !== '' && strlen($candidate) < strlen($body)) {
                $encoded = $candidate;
                $encoding = 'gzip';
            }
        }

        if ($encoded === null || $encoding === null) {
            return $response;
        }

        $response->setContent($encoded);
        $response->headers->set('Content-Encoding', $encoding);
        $response->headers->set('Content-Length', (string) strlen($encoded));
        $response->headers->remove('ETag');
        $this->appendVary($response, 'Accept-Encoding');

        return $response;
    }

    private function shouldCompress(Request $request, Response $response): bool
    {
        if (! $request->isMethod('GET')) {
            return false;
        }

        if ($request->headers->has('Range')) {
            return false;
        }

        if ($response instanceof StreamedResponse || $response instanceof BinaryFileResponse) {
            return false;
        }

        $status = $response->getStatusCode();
        if ($status < 200 || $status >= 300 || $status === 204) {
            return false;
        }

        if ($response->headers->has('Content-Encoding')) {
            return false;
        }

        $zlibIni = strtolower((string) ini_get('zlib.output_compression'));
        if ($zlibIni !== '' && $zlibIni !== '0' && $zlibIni !== 'off') {
            return false;
        }

        if ($request->is(...self::EXCLUDED_PATHS)) {
            return false;
        }

        // Skip compressing authenticated responses to mitigate BREACH side-channel risk on CSRF/session data.
        if ($request->user() !== null) {
            return false;
        }

        $contentType = strtolower((string) $response->headers->get('Content-Type', ''));
        foreach (self::COMPRESSIBLE_PREFIXES as $prefix) {
            if (str_starts_with($contentType, $prefix)) {
                return true;
            }
        }

        return false;
    }

    private function acceptsEncoding(string $header, string $target): bool
    {
        if ($header === '') {
            return false;
        }

        foreach (explode(',', strtolower($header)) as $part) {
            $segments = array_map('trim', explode(';', $part));
            $name = $segments[0] ?? '';
            if ($name !== $target) {
                continue;
            }

            $q = 1.0;
            for ($i = 1, $n = count($segments); $i < $n; $i++) {
                if (str_starts_with($segments[$i], 'q=')) {
                    $q = (float) substr($segments[$i], 2);
                }
            }

            return $q > 0.0;
        }

        return false;
    }

    private function appendVary(Response $response, string $value): void
    {
        $existing = (string) $response->headers->get('Vary', '');
        $parts = array_values(array_filter(array_map('trim', explode(',', $existing))));

        foreach ($parts as $part) {
            if (strcasecmp($part, $value) === 0) {
                return;
            }
        }

        $parts[] = $value;
        $response->headers->set('Vary', implode(', ', $parts));
    }
}
