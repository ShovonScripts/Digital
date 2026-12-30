<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class ClientErrorController extends Controller
{
    private const ALLOWED_SOURCES = [
        'react_boundary',
        'react_modal_boundary',
        'window_error',
        'unhandled_rejection',
        'api_request',
        'inertia_search',
    ];

    public function store(Request $request): Response
    {
        $validated = $request->validate([
            'source' => ['required', 'string', 'in:'.implode(',', self::ALLOWED_SOURCES)],
            'name' => ['nullable', 'string', 'max:120'],
            'message' => ['required', 'string', 'max:500'],
            'path' => ['nullable', 'string', 'max:255'],
            'component' => ['nullable', 'string', 'max:200'],
            'status' => ['nullable', 'integer', 'min:0', 'max:599'],
            'request_id' => ['nullable', 'string', 'max:64'],
            'stack' => ['nullable', 'string', 'max:1500'],
        ]);

        // Strip any query string or fragment so tokens/emails in URLs are never logged.
        $rawPath = (string) ($validated['path'] ?? '/');
        $cleanPath = (string) (parse_url($rawPath, PHP_URL_PATH) ?: '/');
        $cleanPath = Str::limit('/'.ltrim($cleanPath, '/'), 200, '');

        $level = in_array($validated['source'], ['react_boundary', 'window_error'], true)
            ? 'error'
            : 'warning';

        $user = $request->user();
        $payload = [
            'source' => $validated['source'],
            'error_name' => Str::limit((string) ($validated['name'] ?? 'Error'), 120, ''),
            'error_message' => $this->sanitize($validated['message']),
            'client_path' => $cleanPath,
            'component' => isset($validated['component']) ? Str::limit($validated['component'], 200, '') : null,
            'upstream_status' => $validated['status'] ?? null,
            'upstream_request_id' => isset($validated['request_id']) && preg_match('/^[A-Za-z0-9\-_]{8,64}$/', $validated['request_id']) === 1
                ? $validated['request_id']
                : null,
            'stack' => isset($validated['stack']) ? $this->sanitize(Str::limit($validated['stack'], 1000, '')) : null,
            'user_id' => $user?->id,
            'role' => $user?->role,
            'ip' => $request->ip(),
            'user_agent' => Str::limit((string) $request->userAgent(), 160, ''),
        ];

        Log::log($level, 'frontend.error', array_filter($payload, static fn (mixed $v): bool => $v !== null));

        return response()->noContent();
    }

    private function sanitize(string $value): string
    {
        // Strip email addresses and query-string secrets from client error messages/stacks
        $clean = preg_replace('/[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/', '[email]', $value) ?? $value;
        $clean = preg_replace('/([?&](?:token|key|secret|signature|api_key|password|access_token)=)[^&\s"\']+/i', '$1[REDACTED]', $clean) ?? $clean;

        return $clean;
    }
}
