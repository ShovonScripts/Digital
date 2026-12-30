<?php

namespace App\Http\Controllers;

use App\Models\CaseStudy;
use App\Models\SiteSetting;
use App\Services\PublicContentCache;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    public function home(): Response
    {
        $site = SiteSetting::getAllCached();
        $services = PublicContentCache::services();
        $caseStudies = collect(PublicContentCache::caseStudies());
        $workLimit = max(2, min(6, (int) ($site['homepage_work_limit'] ?? 4)));

        $featured = $caseStudies->where('is_featured', true)->values();
        if ($featured->isEmpty()) {
            $featured = $caseStudies->take($workLimit)->values();
        }

        $showTestimonials = ($site['homepage_show_testimonials'] ?? '1') === '1';
        $showInsights = ($site['homepage_show_insights'] ?? '1') === '1';

        return Inertia::render('Home', [
            'services' => $services,
            'featuredWork' => $featured,
            'allWork' => $caseStudies->values(),
            'testimonials' => $showTestimonials ? PublicContentCache::testimonials() : [],
            'latestInsights' => $showInsights ? PublicContentCache::latestPosts(3) : [],
        ])->withViewData([
            'seo' => [
                'title' => $site['default_seo_title'] ?? 'Nasir Digital Consultancy (NDC) — Strategic Digital Consultancy & Integrated Execution',
                'description' => $site['default_seo_description'] ?? 'UK-registered executive digital consultancy uniting business strategy, cinema-grade video production, brand design, web/app engineering, and full-funnel marketing under one roof.',
                'image' => asset('images/ndc/hero-boardroom.jpg'),
                'type' => 'website',
            ],
        ]);
    }

    public function capabilities(): Response
    {
        return Inertia::render('Capabilities', [
            'services' => PublicContentCache::services(),
        ])->withViewData([
            'seo' => [
                'title' => 'Capabilities | Nasir Digital Consultancy (NDC)',
                'description' => 'Explore our five integrated in-house disciplines: strategic consultancy, video production, brand design, web and mobile engineering, and digital marketing.',
                'image' => asset('images/ndc/pillar-design.jpg'),
                'type' => 'website',
            ],
        ]);
    }

    public function work(Request $request): Response
    {
        return Inertia::render('Work', [
            'caseStudies' => PublicContentCache::caseStudies(),
            'initialCategory' => (string) $request->query('category', 'all'),
        ])->withViewData([
            'seo' => [
                'title' => 'Selected Work & Blueprints | Nasir Digital Consultancy (NDC)',
                'description' => 'Explore integrated B2B execution blueprints across consultancy, video post-production, brand identity, software engineering, and full-funnel marketing.',
                'image' => asset('images/ndc/pillar-video.jpg'),
                'type' => 'website',
            ],
        ]);
    }

    public function caseStudy(string $slug): Response
    {
        $caseStudy = CaseStudy::published()->with('images')->where('slug', $slug)->firstOrFail();

        $related = CaseStudy::published()
            ->where('id', '!=', $caseStudy->id)
            ->take(3)
            ->get();

        $ogImage = asset('images/ndc/hero-boardroom.jpg');
        if ($caseStudy->thumbnail_path) {
            $jpgTwin = preg_replace('/\.webp$/i', '.jpg', $caseStudy->thumbnail_path);
            if ($jpgTwin !== $caseStudy->thumbnail_path && file_exists(public_path(ltrim($jpgTwin, '/')))) {
                $ogImage = url($jpgTwin);
            } else {
                $ogImage = url($caseStudy->thumbnail_path);
            }
        }

        return Inertia::render('CaseStudyShow', [
            'caseStudy' => $caseStudy,
            'related' => $related,
        ])->withViewData([
            'seo' => [
                'title' => $caseStudy->seo_title ?: ($caseStudy->title.' | NDC Case Blueprint'),
                'description' => $caseStudy->seo_description ?: $caseStudy->summary,
                'image' => $ogImage,
                'type' => 'article',
            ],
        ]);
    }

    public function process(): Response
    {
        return Inertia::render('Process', [
            'services' => PublicContentCache::services(),
        ])->withViewData([
            'seo' => [
                'title' => 'Operating Process | Nasir Digital Consultancy (NDC)',
                'description' => 'How NDC diagnoses commercial bottlenecks first, then coordinates creative, engineering, and marketing teams through one accountable operating cadence.',
                'image' => asset('images/ndc/hero-boardroom.jpg'),
                'type' => 'website',
            ],
        ]);
    }

    public function about(): Response
    {
        $faqs = PublicContentCache::faqs();
        $faqJsonLd = [
            '@context' => 'https://schema.org',
            '@type' => 'FAQPage',
            'mainEntity' => collect($faqs)->map(fn ($faq) => [
                '@type' => 'Question',
                'name' => $faq['question'],
                'acceptedAnswer' => [
                    '@type' => 'Answer',
                    'text' => $faq['answer'],
                ],
            ])->values()->all(),
        ];

        return Inertia::render('About', [
            'services' => PublicContentCache::services(),
            'faqs' => $faqs,
        ])->withViewData([
            'seo' => [
                'title' => 'About NDC | Nasir Digital Consultancy Limited',
                'description' => 'Registered in England & Wales (Company No. 15349586). Meet the consultancy framework uniting executive strategy, creative production, engineering, and growth marketing.',
                'image' => asset('images/ndc/hero-boardroom.jpg'),
                'type' => 'website',
                'jsonLd' => $faqJsonLd,
            ],
        ]);
    }

    public function audit(Request $request): Response
    {
        return Inertia::render('Audit', [
            'services' => PublicContentCache::services(),
            'preselectedService' => (string) $request->query('discipline', ''),
            'preselectedModel' => (string) $request->query('model', ''),
        ])->withViewData([
            'seo' => [
                'title' => 'Book a Strategy Audit | Nasir Digital Consultancy (NDC)',
                'description' => 'Request a structured 30-minute diagnostic consultation with Nasir Digital Consultancy. Receive a custom reference code and response within one business day.',
                'image' => asset('images/ndc/hero-boardroom.jpg'),
                'type' => 'website',
            ],
        ]);
    }

    public function legal(string $slug): Response
    {
        $site = SiteSetting::getAllCached();
        $allowed = ['privacy', 'terms', 'sla'];
        abort_unless(in_array($slug, $allowed, true), 404);

        $titles = [
            'privacy' => 'Privacy Policy',
            'terms' => 'Terms of Service',
            'sla' => 'Service Level Agreement (SLA)',
        ];

        return Inertia::render('Legal', [
            'slug' => $slug,
            'title' => $titles[$slug],
            'site' => $site,
        ])->withViewData([
            'seo' => [
                'title' => $titles[$slug].' | Nasir Digital Consultancy (NDC)',
                'description' => $titles[$slug].' for NASIR DIGITAL CONSULTANCY LIMITED (Company No. '.$site['company_number'].').',
                'image' => asset('images/ndc/hero-boardroom.jpg'),
                'type' => 'website',
            ],
        ]);
    }
}
