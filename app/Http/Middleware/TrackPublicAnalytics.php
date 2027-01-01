<?php

namespace App\Http\Middleware;

use App\Models\PageView;
use App\Services\TelegramNotifier;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class TrackPublicAnalytics
{
    private const BOT_PATTERN = '/(googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|sogou|exabot|facebot|facebookexternalhit|ia_archiver|semrushbot|ahrefsbot|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|twitterbot|linkedinbot|whatsapp|applebot|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|curl\/|wget\/|python-requests|go-http-client|headlesschrome)/i';

    private static ?int $lastWarnedAt = null;

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        try {
            if (! $this->shouldTrack($request, $response)) {
                return $response;
            }

            $path = '/'.ltrim($request->path(), '/');
            if ($path === '//') {
                $path = '/';
            }

            [$resourceType, $resourceSlug] = $this->classifyPath($path);
            [$leadSource, $referrerHost, $referrerUrl] = $this->resolveAttribution($request);

            if ($request->hasSession()) {
                $hasUtm = $request->filled('utm_source');
                if (! $request->session()->has('ndc_attribution') || $hasUtm) {
                    $request->session()->put('ndc_attribution', [
                        'lead_source' => $leadSource,
                        'referrer_url' => $referrerUrl,
                        'landing_path' => Str::limit($path, 255, ''),
                    ]);
                }
            }

            $today = now()->toDateString();
            $salt = (string) config('app.key', 'ndc-analytics');
            $visitorHash = hash('sha256', $salt.'|'.$today.'|'.($request->ip() ?? '0.0.0.0').'|'.Str::limit((string) $request->userAgent(), 200, ''));

            PageView::create([
                'path' => Str::limit($path, 255, ''),
                'resource_type' => $resourceType,
                'resource_slug' => $resourceSlug ? Str::limit($resourceSlug, 180, '') : null,
                'lead_source' => Str::limit($leadSource, 100, ''),
                'referrer_host' => $referrerHost ? Str::limit($referrerHost, 120, '') : null,
                'visitor_hash' => $visitorHash,
                'viewed_on' => $today,
                'created_at' => now(),
            ]);

            app(TelegramNotifier::class)->notifyPageVisit(
                $request,
                Str::limit($path, 255, ''),
                $resourceType,
                $resourceSlug ? Str::limit($resourceSlug, 180, '') : null,
                Str::limit($leadSource, 100, ''),
                $referrerHost ? Str::limit($referrerHost, 120, '') : null,
                $visitorHash
            );
        } catch (\Throwable $e) {
            // Analytics must never interrupt public page rendering; throttle failure logs.
            $now = time();
            if (self::$lastWarnedAt === null || ($now - self::$lastWarnedAt) >= 300) {
                self::$lastWarnedAt = $now;
                Log::warning('analytics.track_failed', [
                    'exception' => $e::class,
                    'path' => Str::limit('/'.ltrim($request->path(), '/'), 120, ''),
                ]);
            }
        }

        return $response;
    }

    private function shouldTrack(Request $request, Response $response): bool
    {
        if (! $request->isMethod('GET') || $response->getStatusCode() !== 200) {
            return false;
        }

        if ($request->headers->has('X-Inertia-Partial-Data')) {
            return false;
        }

        if (
            (method_exists($request, 'prefetch') && $request->prefetch()) ||
            strtolower((string) $request->headers->get('Purpose', '')) === 'prefetch' ||
            strtolower((string) $request->headers->get('X-Purpose', '')) === 'prefetch'
        ) {
            return false;
        }

        if (
            $request->is('admin') ||
            $request->is('admin/*') ||
            $request->is('p/*') ||
            $request->is('preview/*') ||
            $request->is('newsletter/*') ||
            $request->is('search') ||
            $request->is('manifest.webmanifest') ||
            $request->is('sw.js') ||
            $request->is('offline.html') ||
            $request->is('icons/*') ||
            $request->is('_inertia/*') ||
            $request->is('up') ||
            $request->is('health/*') ||
            $request->is('telemetry/*') ||
            $request->is('robots.txt') ||
            $request->is('sitemap.xml') ||
            $request->is('storage/*') ||
            $request->is('images/*') ||
            $request->is('build/*')
        ) {
            return false;
        }

        $ua = (string) $request->userAgent();
        if ($ua !== '' && preg_match(self::BOT_PATTERN, $ua) === 1) {
            return false;
        }

        return true;
    }

    /**
     * @return array{0: string, 1: ?string}
     */
    private function classifyPath(string $path): array
    {
        if ($path === '/') {
            return ['home', null];
        }
        if ($path === '/capabilities') {
            return ['capabilities', null];
        }
        if ($path === '/work') {
            return ['work', null];
        }
        if (str_starts_with($path, '/work/')) {
            return ['case_study', trim(Str::after($path, '/work/'), '/') ?: null];
        }
        if ($path === '/insights') {
            return ['insights', null];
        }
        if (str_starts_with($path, '/insights/')) {
            return ['post', trim(Str::after($path, '/insights/'), '/') ?: null];
        }
        if ($path === '/process') {
            return ['process', null];
        }
        if ($path === '/about') {
            return ['about', null];
        }
        if ($path === '/audit') {
            return ['audit', null];
        }
        if (str_starts_with($path, '/legal/')) {
            return ['legal', trim(Str::after($path, '/legal/'), '/') ?: null];
        }

        return ['other', null];
    }

    /**
     * @return array{0: string, 1: ?string, 2: ?string}
     */
    private function resolveAttribution(Request $request): array
    {
        $utm = trim((string) $request->query('utm_source', ''));
        $rawReferer = trim((string) $request->headers->get('referer', ''));
        $referrerHost = null;
        $referrerUrl = null;

        if ($rawReferer !== '' && filter_var($rawReferer, FILTER_VALIDATE_URL)) {
            $parsed = parse_url($rawReferer);
            $scheme = strtolower((string) ($parsed['scheme'] ?? ''));
            $host = strtolower((string) ($parsed['host'] ?? ''));
            $currentHost = strtolower((string) $request->getHost());

            if (in_array($scheme, ['http', 'https'], true) && $host !== '' && $host !== $currentHost) {
                $referrerHost = preg_replace('/^www\./', '', $host);
                $referrerUrl = Str::limit(
                    $scheme.'://'.$host.($parsed['path'] ?? ''),
                    255,
                    ''
                );
            }
        }

        if ($utm !== '') {
            $cleanUtm = preg_replace('/[^A-Za-z0-9 _\-]/', '', $utm) ?? '';
            $cleanUtm = trim($cleanUtm);
            if ($cleanUtm !== '') {
                return [$this->normalizeChannelName($cleanUtm), $referrerHost, $referrerUrl];
            }
        }

        if ($referrerHost !== null) {
            return [$this->normalizeReferrerHost($referrerHost), $referrerHost, $referrerUrl];
        }

        return ['Direct', null, null];
    }

    private function normalizeChannelName(string $value): string
    {
        return match (strtolower($value)) {
            'google', 'google_ads', 'adwords' => 'Google',
            'youtube', 'yt' => 'YouTube',
            'linkedin', 'li' => 'LinkedIn',
            'facebook', 'fb', 'meta' => 'Meta / Facebook',
            'instagram', 'ig' => 'Instagram',
            'twitter', 'x' => 'X / Twitter',
            'whatsapp', 'wa' => 'WhatsApp',
            'email', 'newsletter' => 'Email',
            default => Str::title(str_replace(['_', '-'], ' ', Str::limit($value, 50, ''))),
        };
    }

    private function normalizeReferrerHost(string $host): string
    {
        if (str_contains($host, 'google.')) {
            return 'Google Search';
        }
        if (str_contains($host, 'bing.com')) {
            return 'Bing Search';
        }
        if (str_contains($host, 'youtube.com') || $host === 'youtu.be') {
            return 'YouTube';
        }
        if (str_contains($host, 'linkedin.com') || $host === 'lnkd.in') {
            return 'LinkedIn';
        }
        if (str_contains($host, 'facebook.com') || $host === 'fb.me') {
            return 'Meta / Facebook';
        }
        if (str_contains($host, 'instagram.com')) {
            return 'Instagram';
        }
        if ($host === 't.co' || str_contains($host, 'twitter.com') || $host === 'x.com') {
            return 'X / Twitter';
        }

        return $host;
    }
}
