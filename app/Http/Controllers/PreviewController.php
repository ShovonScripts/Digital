<?php

namespace App\Http\Controllers;

use App\Models\CaseStudy;
use App\Models\Post;
use App\Services\ImageOptimizer;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Inertia\Inertia;

class PreviewController extends Controller
{
    public function post(Request $request, Post $post): HttpResponse
    {
        $post->load(['category:id,name,slug', 'author:id,name']);
        $data = $post->toArray();
        $data['featured_image_variants'] = ImageOptimizer::existingVariantWidths($post->featured_image_path);

        $expiresTs = $request->query('expires');
        $expiresLabel = is_numeric($expiresTs) ? date('d M Y, H:i', (int) $expiresTs).' UTC' : null;

        $response = Inertia::render('InsightShow', [
            'post' => $data,
            'related' => [],
            'canonicalUrl' => url('/insights/'.$post->slug),
            'isPreview' => true,
            'previewExpiresAt' => $expiresLabel,
        ])->withViewData([
            'seo' => [
                'title' => '[DRAFT PREVIEW] '.$post->title,
                'description' => $post->excerpt,
                'type' => 'article',
            ],
        ])->toResponse($request);

        $response->headers->set('X-Robots-Tag', 'noindex, nofollow');
        $response->headers->set('Cache-Control', 'no-store, private');

        return $response;
    }

    public function caseStudy(Request $request, CaseStudy $caseStudy): HttpResponse
    {
        $caseStudy->load('images');
        $data = $caseStudy->toArray();
        $data['thumbnail_variants'] = ImageOptimizer::existingVariantWidths($caseStudy->thumbnail_path);
        if (! empty($data['images']) && is_array($data['images'])) {
            foreach ($data['images'] as $i => $img) {
                $data['images'][$i]['variants'] = ImageOptimizer::existingVariantWidths($img['image_path'] ?? null);
            }
        }

        $expiresTs = $request->query('expires');
        $expiresLabel = is_numeric($expiresTs) ? date('d M Y, H:i', (int) $expiresTs).' UTC' : null;

        $response = Inertia::render('CaseStudyShow', [
            'caseStudy' => $data,
            'related' => [],
            'isPreview' => true,
            'previewExpiresAt' => $expiresLabel,
        ])->withViewData([
            'seo' => [
                'title' => '[DRAFT PREVIEW] '.$caseStudy->title,
                'description' => $caseStudy->summary,
                'type' => 'article',
            ],
        ])->toResponse($request);

        $response->headers->set('X-Robots-Tag', 'noindex, nofollow');
        $response->headers->set('Cache-Control', 'no-store, private');

        return $response;
    }
}
