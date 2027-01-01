<?php

namespace App\Http\Controllers;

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
        $caseStudyCards = PublicContentCache::caseStudyCards();

        $showTestimonials = ($site['homepage_show_testimonials'] ?? '1') === '1';
        $showInsights = ($site['homepage_show_insights'] ?? '1') === '1';
        $defaultOg = ! empty($site['default_og_image_path'])
            ? url($site['default_og_image_path'])
            : asset('images/ndc/hero-boardroom.jpg');

        return Inertia::render('Home', [
            'services' => $services,
            'allWork' => $caseStudyCards,
            'workCategories' => PublicContentCache::workCategories(),
            'processStages' => PublicContentCache::processStages(),
            'engagementModels' => PublicContentCache::engagementModels(),
            'testimonials' => $showTestimonials ? PublicContentCache::testimonials() : [],
            'latestInsights' => $showInsights ? PublicContentCache::latestPosts(3) : [],
        ])->withViewData([
            'seo' => [
                'title' => $site['default_seo_title'] ?? 'Nasir Digital Consultancy (NDC) — Strategic Digital Consultancy & Integrated Execution',
                'description' => $site['default_seo_description'] ?? 'UK-registered executive digital consultancy uniting business strategy, cinema-grade video production, brand design, web/app engineering, and full-funnel marketing under one roof.',
                'image' => $defaultOg,
                'type' => 'website',
            ],
        ]);
    }

    public function capabilities(): Response
    {
        $site = SiteSetting::getAllCached();
        $defaultOg = ! empty($site['default_og_image_path'])
            ? url($site['default_og_image_path'])
            : asset('images/ndc/pillar-design.jpg');

        return Inertia::render('Capabilities', [
            'services' => PublicContentCache::services(),
        ])->withViewData([
            'seo' => [
                'title' => $site['seo_capabilities_title'] ?? 'Capabilities | Nasir Digital Consultancy (NDC)',
                'description' => $site['seo_capabilities_description'] ?? 'Explore our five integrated in-house disciplines: strategic consultancy, video production, brand design, web and mobile engineering, and digital marketing.',
                'image' => $defaultOg,
                'type' => 'website',
                'breadcrumbs' => [
                    ['name' => 'Home', 'url' => url('/')],
                    ['name' => 'Capabilities', 'url' => url('/capabilities')],
                ],
            ],
        ]);
    }

    public function work(Request $request): Response
    {
        $site = SiteSetting::getAllCached();
        $defaultOg = ! empty($site['default_og_image_path'])
            ? url($site['default_og_image_path'])
            : asset('images/ndc/pillar-video.jpg');

        return Inertia::render('Work', [
            'caseStudies' => PublicContentCache::caseStudyCards(),
            'workCategories' => PublicContentCache::workCategories(),
            'initialCategory' => $this->queryStringParam($request, 'category', 'all'),
        ])->withViewData([
            'seo' => [
                'title' => $site['seo_work_title'] ?? 'Selected Work & Blueprints | Nasir Digital Consultancy (NDC)',
                'description' => $site['seo_work_description'] ?? 'Explore integrated B2B execution blueprints across consultancy, video post-production, brand identity, software engineering, and full-funnel marketing.',
                'image' => $defaultOg,
                'type' => 'website',
                'breadcrumbs' => [
                    ['name' => 'Home', 'url' => url('/')],
                    ['name' => 'Work', 'url' => url('/work')],
                ],
            ],
        ]);
    }

    public function caseStudy(string $slug): Response
    {
        $caseStudy = PublicContentCache::caseStudyBySlug($slug);
        abort_if($caseStudy === null, 404);

        $related = collect(PublicContentCache::caseStudyCards())
            ->where('id', '!=', $caseStudy['id'])
            ->take(3)
            ->values()
            ->all();

        $ogImage = asset('images/ndc/hero-boardroom.jpg');
        if (! empty($caseStudy['thumbnail_path'])) {
            $thumb = (string) $caseStudy['thumbnail_path'];
            $jpgTwin = preg_replace('/\.webp$/i', '.jpg', $thumb);
            if ($jpgTwin !== $thumb && file_exists(public_path(ltrim($jpgTwin, '/')))) {
                $ogImage = url($jpgTwin);
            } else {
                $ogImage = url($thumb);
            }
        }

        return Inertia::render('CaseStudyShow', [
            'caseStudy' => $caseStudy,
            'related' => $related,
        ])->withViewData([
            'seo' => [
                'title' => ($caseStudy['seo_title'] ?? null) ?: ($caseStudy['title'].' | NDC Case Blueprint'),
                'description' => ($caseStudy['seo_description'] ?? null) ?: ($caseStudy['summary'] ?? ''),
                'image' => $ogImage,
                'type' => 'article',
                'breadcrumbs' => [
                    ['name' => 'Home', 'url' => url('/')],
                    ['name' => 'Work', 'url' => url('/work')],
                    ['name' => $caseStudy['title'], 'url' => url('/work/'.$caseStudy['slug'])],
                ],
            ],
        ]);
    }

    public function process(): Response
    {
        $site = SiteSetting::getAllCached();
        $defaultOg = ! empty($site['default_og_image_path'])
            ? url($site['default_og_image_path'])
            : asset('images/ndc/hero-boardroom.jpg');

        return Inertia::render('Process', [
            'services' => PublicContentCache::services(),
            'stages' => PublicContentCache::processStages(),
        ])->withViewData([
            'seo' => [
                'title' => $site['seo_process_title'] ?? 'Operating Process | Nasir Digital Consultancy (NDC)',
                'description' => $site['seo_process_description'] ?? 'How NDC diagnoses commercial bottlenecks first, then coordinates creative, engineering, and marketing teams through one accountable operating cadence.',
                'image' => $defaultOg,
                'type' => 'website',
                'breadcrumbs' => [
                    ['name' => 'Home', 'url' => url('/')],
                    ['name' => 'Process', 'url' => url('/process')],
                ],
            ],
        ]);
    }

    public function about(): Response
    {
        $site = SiteSetting::getAllCached();
        $faqs = PublicContentCache::faqs();
        $faqJsonLd = PublicContentCache::faqJsonLd();
        $defaultOg = ! empty($site['default_og_image_path'])
            ? url($site['default_og_image_path'])
            : asset('images/ndc/hero-boardroom.jpg');

        return Inertia::render('About', [
            'services' => PublicContentCache::services(),
            'faqs' => $faqs,
        ])->withViewData([
            'seo' => [
                'title' => $site['seo_about_title'] ?? 'About NDC | Nasir Digital Consultancy Limited',
                'description' => $site['seo_about_description'] ?? 'Registered in England & Wales (Company No. 15349586). Meet the consultancy framework uniting executive strategy, creative production, engineering, and growth marketing.',
                'image' => $defaultOg,
                'type' => 'website',
                'jsonLd' => $faqJsonLd,
                'breadcrumbs' => [
                    ['name' => 'Home', 'url' => url('/')],
                    ['name' => 'About', 'url' => url('/about')],
                ],
            ],
        ]);
    }

    public function audit(Request $request): Response
    {
        $site = SiteSetting::getAllCached();
        $defaultOg = ! empty($site['default_og_image_path'])
            ? url($site['default_og_image_path'])
            : asset('images/ndc/hero-boardroom.jpg');

        return Inertia::render('Audit', [
            'services' => PublicContentCache::services(),
            'engagementModels' => PublicContentCache::engagementModels(),
            'preselectedService' => $this->queryStringParam($request, 'discipline'),
            'preselectedModel' => $this->queryStringParam($request, 'model'),
        ])->withViewData([
            'seo' => [
                'title' => $site['seo_audit_title'] ?? 'Book a Strategy Audit | Nasir Digital Consultancy (NDC)',
                'description' => $site['seo_audit_description'] ?? 'Request a structured 30-minute diagnostic consultation with Nasir Digital Consultancy. Receive a custom reference code and response within one business day.',
                'image' => $defaultOg,
                'type' => 'website',
                'breadcrumbs' => [
                    ['name' => 'Home', 'url' => url('/')],
                    ['name' => 'Book Strategy Audit', 'url' => url('/audit')],
                ],
            ],
        ]);
    }

    public function legal(string $slug): Response
    {
        $site = SiteSetting::getAllCached();
        $page = PublicContentCache::legalPageBySlug($slug);
        abort_if($page === null, 404);

        $tokens = [
            '{{company_name}}' => (string) ($site['company_name'] ?? 'NASIR DIGITAL CONSULTANCY LIMITED'),
            '{{short_name}}' => (string) ($site['short_name'] ?? 'Nasir Digital Consultancy'),
            '{{company_number}}' => (string) ($site['company_number'] ?? '15349586'),
            '{{registration_jurisdiction}}' => (string) ($site['registration_jurisdiction'] ?? 'Registered in England & Wales'),
            '{{office_address}}' => (string) ($site['office_address'] ?? ''),
            '{{contact_email}}' => (string) ($site['contact_email'] ?? 'info@ndc-agency.co.uk'),
            '{{whatsapp_number}}' => (string) ($site['whatsapp_number'] ?? ''),
            '{{business_hours}}' => (string) ($site['business_hours'] ?? ''),
        ];

        $bodyMarkdown = strtr((string) ($page['body_markdown'] ?? ''), $tokens);
        $title = (string) ($page['title'] ?? ucfirst($slug));
        $seoTitle = ($page['seo_title'] ?? null) ?: ($title.' | '.$tokens['{{short_name}}']);
        $seoDesc = ($page['seo_description'] ?? null) ?: ($title.' for '.$tokens['{{company_name}}'].' (Company No. '.$tokens['{{company_number}}'].').');

        return Inertia::render('Legal', [
            'slug' => $page['slug'],
            'title' => $title,
            'bodyMarkdown' => $bodyMarkdown,
            'seoTitle' => $seoTitle,
        ])->withViewData([
            'seo' => [
                'title' => $seoTitle,
                'description' => $seoDesc,
                'image' => asset('images/ndc/hero-boardroom.jpg'),
                'type' => 'website',
                'breadcrumbs' => [
                    ['name' => 'Home', 'url' => url('/')],
                    ['name' => $title, 'url' => url('/legal/'.$page['slug'])],
                ],
            ],
        ]);
    }
}
