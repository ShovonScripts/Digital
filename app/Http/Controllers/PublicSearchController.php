<?php

namespace App\Http\Controllers;

use App\Models\CaseStudy;
use App\Models\Faq;
use App\Models\Post;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicSearchController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = mb_substr(trim($this->queryStringParam($request, 'q')), 0, 80);

        if (mb_strlen($query) < 2) {
            return response()->json(['results' => [], 'query' => $query]);
        }

        $escaped = $this->escapeLike($query);
        $like = "%{$escaped}%";
        $results = [];

        $services = Service::active()
            ->select(['id', 'slug', 'title', 'summary', 'pillar_number'])
            ->where(function ($q) use ($like) {
                $q->whereRaw("title LIKE ? ESCAPE '!'", [$like])
                    ->orWhereRaw("summary LIKE ? ESCAPE '!'", [$like])
                    ->orWhereRaw("description LIKE ? ESCAPE '!'", [$like]);
            })
            ->limit(4)
            ->get();

        foreach ($services as $service) {
            $results[] = [
                'type' => 'Capability',
                'title' => $service->title,
                'subtitle' => mb_strimwidth(strip_tags((string) $service->summary), 0, 100, '...'),
                'href' => '/capabilities#'.$service->slug,
            ];
        }

        $work = CaseStudy::published()
            ->select(['id', 'slug', 'title', 'summary', 'client_sector'])
            ->where(function ($q) use ($like) {
                $q->whereRaw("title LIKE ? ESCAPE '!'", [$like])
                    ->orWhereRaw("summary LIKE ? ESCAPE '!'", [$like])
                    ->orWhereRaw("client_sector LIKE ? ESCAPE '!'", [$like]);
            })
            ->limit(4)
            ->get();

        foreach ($work as $item) {
            $results[] = [
                'type' => 'Case Blueprint',
                'title' => $item->title,
                'subtitle' => ($item->client_sector ? $item->client_sector.' · ' : '').mb_strimwidth(strip_tags((string) $item->summary), 0, 80, '...'),
                'href' => '/work/'.$item->slug,
            ];
        }

        $posts = Post::live()
            ->select(['id', 'slug', 'title', 'excerpt', 'reading_time_minutes'])
            ->where(function ($q) use ($like) {
                $q->whereRaw("title LIKE ? ESCAPE '!'", [$like])
                    ->orWhereRaw("excerpt LIKE ? ESCAPE '!'", [$like])
                    ->orWhereRaw("content LIKE ? ESCAPE '!'", [$like]);
            })
            ->limit(4)
            ->get();

        foreach ($posts as $post) {
            $results[] = [
                'type' => 'Insight',
                'title' => $post->title,
                'subtitle' => ($post->reading_time_minutes ?: 1).' min read · '.mb_strimwidth(strip_tags((string) $post->excerpt), 0, 80, '...'),
                'href' => '/insights/'.$post->slug,
            ];
        }

        $faqs = Faq::published()
            ->select(['id', 'question', 'answer'])
            ->where(function ($q) use ($like) {
                $q->whereRaw("question LIKE ? ESCAPE '!'", [$like])
                    ->orWhereRaw("answer LIKE ? ESCAPE '!'", [$like]);
            })
            ->limit(3)
            ->get();

        foreach ($faqs as $faq) {
            $results[] = [
                'type' => 'FAQ',
                'title' => $faq->question,
                'subtitle' => mb_strimwidth(strip_tags((string) $faq->answer), 0, 100, '...'),
                'href' => '/about#faq',
            ];
        }

        return response()->json([
            'query' => $query,
            'results' => $results,
        ]);
    }
}
