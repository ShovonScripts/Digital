<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    @php
        $siteMeta = \App\Models\SiteSetting::getAllCached();
        $seoTitle = $seo['title'] ?? ($siteMeta['default_seo_title'] ?? 'Nasir Digital Consultancy (NDC) — Strategic Digital Consultancy');
        $seoDesc = $seo['description'] ?? ($siteMeta['default_seo_description'] ?? 'UK-registered executive digital consultancy uniting business strategy, video production, brand design, web and mobile engineering, and digital marketing.');
        $defaultOg = ! empty($siteMeta['default_og_image_path']) ? url($siteMeta['default_og_image_path']) : asset('images/ndc/hero-boardroom.jpg');
        $seoImage = $seo['image'] ?? $defaultOg;
        $seoType = $seo['type'] ?? 'website';
        $canonicalUrl = $seo['canonical'] ?? url()->current();
        $hexOrDefault = static function (string $key, string $fallback) use ($siteMeta): string {
            $val = trim((string) ($siteMeta[$key] ?? ''));
            return preg_match('/^#[0-9A-Fa-f]{6}$/', $val) === 1 ? $val : $fallback;
        };
        $colorObsidian = $hexOrDefault('theme_color_obsidian', '#0E1116');
        $colorForest = $hexOrDefault('theme_color_forest', '#12352C');
        $colorForestDeep = $hexOrDefault('theme_color_forest_deep', '#0D2821');
        $colorBrass = $hexOrDefault('theme_color_brass', '#C6923A');
        $colorBrassSoft = $hexOrDefault('theme_color_brass_soft', '#D9AC5B');
        $customFavicon = trim((string) ($siteMeta['favicon_path'] ?? ''));
        $faviconMime = str_ends_with(strtolower($customFavicon), '.ico') ? 'image/x-icon' : (str_ends_with(strtolower($customFavicon), '.png') ? 'image/png' : 'image/webp');
        $heroImagePath = trim((string) ($siteMeta['hero_image_path'] ?? '/images/ndc/hero-boardroom.webp')) ?: '/images/ndc/hero-boardroom.webp';
        $isDefaultHero = $heroImagePath === '/images/ndc/hero-boardroom.webp';
        $ga4Id = (! request()->is('admin') && ! request()->is('admin/*')) ? trim((string) ($siteMeta['ga4_measurement_id'] ?? '')) : '';
        $hasAnalyticsConsent = request()->cookie('ndc_cookie_consent') === 'accepted';
        $hasValidGa4 = $hasAnalyticsConsent && $ga4Id !== '' && preg_match('/^G-[A-Z0-9]{4,20}$/', $ga4Id) === 1;
        $shortName = trim((string) ($siteMeta['short_name'] ?? 'Nasir Digital Consultancy')) ?: 'Nasir Digital Consultancy';
        $orgSchema = [
            '@context' => 'https://schema.org',
            '@type' => 'ProfessionalService',
            'name' => $siteMeta['company_name'] ?? 'NASIR DIGITAL CONSULTANCY LIMITED',
            'alternateName' => $shortName,
            'url' => url('/'),
            'email' => $siteMeta['contact_email'] ?? 'info@ndc-agency.co.uk',
            'telephone' => $siteMeta['whatsapp_number'] ?? '+44 7449 728800',
            'address' => [
                '@type' => 'PostalAddress',
                'streetAddress' => $siteMeta['office_address'] ?? '22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom',
                'addressCountry' => 'GB',
            ],
            'sameAs' => array_values(array_filter([
                $siteMeta['youtube_url'] ?? null,
                $siteMeta['linkedin_url'] ?? null,
                $siteMeta['x_url'] ?? null,
                $siteMeta['instagram_url'] ?? null,
            ])),
        ];
        $jsonLdFlags = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
        $breadcrumbSchema = null;
        if (! empty($seo['breadcrumbs']) && is_array($seo['breadcrumbs'])) {
            $breadcrumbSchema = [
                '@context' => 'https://schema.org',
                '@type' => 'BreadcrumbList',
                'itemListElement' => array_values(array_map(
                    static fn (array $crumb, int $idx): array => [
                        '@type' => 'ListItem',
                        'position' => $idx + 1,
                        'name' => (string) ($crumb['name'] ?? ''),
                        'item' => (string) ($crumb['url'] ?? url('/')),
                    ],
                    $seo['breadcrumbs'],
                    array_keys($seo['breadcrumbs'])
                )),
            ];
        }
    @endphp
    <title inertia>{{ $seoTitle }}</title>
    <meta name="description" content="{{ $seoDesc }}">
    <link rel="canonical" href="{{ $canonicalUrl }}">
    <meta name="theme-color" content="{{ $colorObsidian }}">
    <link rel="manifest" href="{{ asset('manifest.webmanifest') }}">
    <link rel="apple-touch-icon" href="{{ asset('icons/icon-192.png') }}">

    <!-- Open Graph / Social Sharing -->
    <meta property="og:site_name" content="{{ $shortName }}">
    <meta property="og:type" content="{{ $seoType }}">
    <meta property="og:title" content="{{ $seoTitle }}">
    <meta property="og:description" content="{{ $seoDesc }}">
    <meta property="og:url" content="{{ $canonicalUrl }}">
    <meta property="og:image" content="{{ $seoImage }}">
    @if(!empty($seo['published_time']))
    <meta property="article:published_time" content="{{ $seo['published_time'] }}">
    @endif
    @if(!empty($seo['modified_time']))
    <meta property="article:modified_time" content="{{ $seo['modified_time'] }}">
    @endif
    @if(!empty($seo['author']))
    <meta name="author" content="{{ $seo['author'] }}">
    @endif
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="{{ $seoTitle }}">
    <meta name="twitter:description" content="{{ $seoDesc }}">
    <meta name="twitter:image" content="{{ $seoImage }}">

    <!-- Structured Data (JSON-LD) -->
    <script type="application/ld+json">{!! json_encode($orgSchema, $jsonLdFlags) !!}</script>
    @if(!empty($seo['jsonLd']))
    <script type="application/ld+json">{!! json_encode($seo['jsonLd'], $jsonLdFlags) !!}</script>
    @endif
    @if($breadcrumbSchema)
    <script type="application/ld+json">{!! json_encode($breadcrumbSchema, $jsonLdFlags) !!}</script>
    @endif

    <!-- Favicon (custom uploaded PNG/WebP/ICO or minimal inline geometric SVG) -->
    @if($customFavicon !== '')
    <link rel="icon" type="{{ $faviconMime }}" href="{{ url($customFavicon) }}">
    @else
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='4' fill='%2312352C'/%3E%3Cpath d='M8 23V9h3.2l6.2 9.4V9h3v14h-3l-6.4-9.6V23H8z' fill='%23F7F8F6'/%3E%3Crect x='22' y='19' width='3' height='4' fill='%23C6923A'/%3E%3C/svg%3E">
    @endif

    <!-- Google Fonts: Newsreader (trimmed variable opsz) + Plus Jakarta Sans — non-blocking load -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link
        id="ndc-google-fonts"
        rel="stylesheet"
        media="print"
        href="https://fonts.googleapis.com/css2?family=Newsreader:ital,wght@0,400;0,500;0,600;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
    >
    <script nonce="{{ \Illuminate\Support\Facades\Vite::cspNonce() }}">
        (function () {
            var link = document.getElementById('ndc-google-fonts');
            if (!link) return;
            if (link.sheet) { link.media = 'all'; return; }
            link.addEventListener('load', function () { link.media = 'all'; }, { once: true });
        })();
    </script>
    <noscript>
        <link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,wght@0,400;0,500;0,600;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    </noscript>

    @if(request()->routeIs('home') && $isDefaultHero)
    <link
        rel="preload"
        as="image"
        type="image/avif"
        href="{{ asset('images/ndc/hero-boardroom.avif') }}"
        imagesrcset="{{ asset('images/ndc/hero-boardroom-480w.avif') }} 480w, {{ asset('images/ndc/hero-boardroom-800w.avif') }} 800w, {{ asset('images/ndc/hero-boardroom.avif') }} 1248w"
        imagesizes="(min-width: 1024px) 50vw, 100vw"
        fetchpriority="high"
    >
    @endif

    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    <style nonce="{{ \Illuminate\Support\Facades\Vite::cspNonce() }}">
        :root {
            --color-obsidian: {{ $colorObsidian }};
            --color-forest: {{ $colorForest }};
            --color-forest-deep: {{ $colorForestDeep }};
            --color-brass: {{ $colorBrass }};
            --color-brass-soft: {{ $colorBrassSoft }};
        }
    </style>
    @if($hasValidGa4)
    <script async src="https://www.googletagmanager.com/gtag/js?id={{ $ga4Id }}" nonce="{{ \Illuminate\Support\Facades\Vite::cspNonce() }}"></script>
    <script nonce="{{ \Illuminate\Support\Facades\Vite::cspNonce() }}">
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', @json($ga4Id));
    </script>
    @endif
    @if(! request()->is('admin') && ! request()->is('admin/*') && ! request()->is('p/*') && ! request()->is('preview/*'))
    <script nonce="{{ \Illuminate\Support\Facades\Vite::cspNonce() }}">
        if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
            window.addEventListener('load', function () {
                navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
            }, { once: true });
        }
    </script>
    @endif
    @inertiaHead
</head>
<body class="bg-[#F7F8F6] text-[#0E1116] antialiased selection:bg-[#12352C] selection:text-[#F7F8F6]">
    @inertia
</body>
</html>
