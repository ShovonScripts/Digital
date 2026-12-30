<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    @php
        $siteMeta = \App\Models\SiteSetting::getAllCached();
        $seoTitle = $seo['title'] ?? ($siteMeta['default_seo_title'] ?? 'Nasir Digital Consultancy (NDC) — Strategic Digital Consultancy');
        $seoDesc = $seo['description'] ?? ($siteMeta['default_seo_description'] ?? 'UK-registered executive digital consultancy uniting business strategy, video production, brand design, web and mobile engineering, and digital marketing.');
        $seoImage = $seo['image'] ?? asset('images/ndc/hero-boardroom.jpg');
        $seoType = $seo['type'] ?? 'website';
        $canonicalUrl = $seo['canonical'] ?? url()->current();
        $ga4Id = (! request()->is('admin') && ! request()->is('admin/*')) ? trim((string) ($siteMeta['ga4_measurement_id'] ?? '')) : '';
        $hasValidGa4 = $ga4Id !== '' && preg_match('/^G-[A-Z0-9]{4,20}$/', $ga4Id) === 1;
        $orgSchema = [
            '@context' => 'https://schema.org',
            '@type' => 'ProfessionalService',
            'name' => $siteMeta['company_name'] ?? 'NASIR DIGITAL CONSULTANCY LIMITED',
            'alternateName' => 'Nasir Digital Consultancy (NDC)',
            'url' => url('/'),
            'email' => $siteMeta['contact_email'] ?? 'info@ndc-agency.co.uk',
            'telephone' => $siteMeta['whatsapp_number'] ?? '+44 7449 728800',
            'address' => [
                '@type' => 'PostalAddress',
                'streetAddress' => '22 Kingsley Terrace',
                'addressLocality' => 'Newcastle Upon Tyne',
                'postalCode' => 'NE4 6PN',
                'addressCountry' => 'GB',
            ],
            'sameAs' => array_values(array_filter([
                $siteMeta['youtube_url'] ?? null,
                $siteMeta['linkedin_url'] ?? null,
                $siteMeta['x_url'] ?? null,
                $siteMeta['instagram_url'] ?? null,
            ])),
        ];
    @endphp
    <title inertia>{{ $seoTitle }}</title>
    <meta name="description" content="{{ $seoDesc }}">
    <link rel="canonical" href="{{ $canonicalUrl }}">
    <meta name="theme-color" content="#0E1116">

    <!-- Open Graph / Social Sharing -->
    <meta property="og:site_name" content="Nasir Digital Consultancy">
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
    <script type="application/ld+json">{!! json_encode($orgSchema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>
    @if(!empty($seo['jsonLd']))
    <script type="application/ld+json">{!! json_encode($seo['jsonLd'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>
    @endif

    <!-- Minimal Inline Geometric Favicon -->
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='4' fill='%2312352C'/%3E%3Cpath d='M8 23V9h3.2l6.2 9.4V9h3v14h-3l-6.4-9.6V23H8z' fill='%23F7F8F6'/%3E%3Crect x='22' y='19' width='3' height='4' fill='%23C6923A'/%3E%3C/svg%3E">

    <!-- Google Fonts: Newsreader (trimmed variable opsz) + Plus Jakarta Sans — non-blocking load -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link
        rel="preload"
        as="style"
        href="https://fonts.googleapis.com/css2?family=Newsreader:ital,wght@0,400;0,500;0,600;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        onload="this.onload=null;this.rel='stylesheet'"
    >
    <noscript>
        <link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,wght@0,400;0,500;0,600;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    </noscript>

    @if(request()->routeIs('home'))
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
    @if($hasValidGa4)
    <script async src="https://www.googletagmanager.com/gtag/js?id={{ $ga4Id }}"></script>
    <script>
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', @json($ga4Id));
    </script>
    @endif
    @inertiaHead
</head>
<body class="bg-[#F7F8F6] text-[#0E1116] antialiased selection:bg-[#12352C] selection:text-[#F7F8F6]">
    @inertia
</body>
</html>
