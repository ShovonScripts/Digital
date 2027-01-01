<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CaseStudy;
use App\Models\Client;
use App\Models\ConsultationRequest;
use App\Models\NewsletterSubscriber;
use App\Models\Post;
use App\Models\Proposal;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class CommandCenterController extends Controller
{
    public function notifications(Request $request): JsonResponse
    {
        $user = $request->user();
        $role = $user->role;

        $counts = [
            'new_leads' => 0,
            'viewed_proposals' => 0,
            'failed_jobs' => 0,
            'subscribers' => 0,
        ];
        $items = [];

        if (in_array($role, [User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT], true)) {
            $counts['new_leads'] = ConsultationRequest::where('status', 'new')->count();
            $recentLeads = ConsultationRequest::query()
                ->where('status', 'new')
                ->latest('id')
                ->limit(4)
                ->get(['id', 'company_name', 'reference_code', 'created_at']);

            foreach ($recentLeads as $lead) {
                $items[] = [
                    'id' => "lead-{$lead->id}",
                    'label' => "New Lead: {$lead->company_name}",
                    'meta' => $lead->reference_code,
                    'href' => '/admin/leads',
                ];
            }
        }

        if (in_array($role, [User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT, User::ROLE_PROJECT_MANAGER, User::ROLE_FINANCE], true)) {
            $counts['viewed_proposals'] = Proposal::whereIn('status', [Proposal::STATUS_VIEWED, Proposal::STATUS_REVISION_REQUESTED])->count();
            $recentProps = Proposal::query()
                ->whereIn('status', [Proposal::STATUS_VIEWED, Proposal::STATUS_REVISION_REQUESTED])
                ->latest('updated_at')
                ->limit(3)
                ->get(['id', 'proposal_number', 'title', 'status']);

            foreach ($recentProps as $prop) {
                $items[] = [
                    'id' => "prop-{$prop->id}",
                    'label' => ($prop->status === 'revision_requested' ? 'Revision: ' : 'Viewed: ').$prop->proposal_number,
                    'meta' => $prop->title,
                    'href' => "/admin/proposals/{$prop->id}",
                ];
            }
        }

        if ($role === User::ROLE_SUPER_ADMIN && Schema::hasTable('failed_jobs')) {
            $counts['failed_jobs'] = DB::table('failed_jobs')->count();
            if ($counts['failed_jobs'] > 0) {
                $items[] = [
                    'id' => 'failed-jobs',
                    'label' => "{$counts['failed_jobs']} Failed Queue Job(s)",
                    'meta' => 'Click to review & retry',
                    'href' => '/admin/jobs',
                ];
            }
        }

        if (in_array($role, [User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR], true) && Schema::hasTable('newsletter_subscribers')) {
            $counts['subscribers'] = NewsletterSubscriber::where('status', 'subscribed')->count();
        }

        $totalBadge = $counts['new_leads'] + $counts['viewed_proposals'] + $counts['failed_jobs'];

        return response()->json([
            'total' => $totalBadge,
            'counts' => $counts,
            'items' => array_slice($items, 0, 8),
        ]);
    }

    public function search(Request $request): JsonResponse
    {
        $q = mb_substr(trim($this->queryStringParam($request, 'q')), 0, 80);
        if (mb_strlen($q) < 2) {
            return response()->json(['results' => []]);
        }

        $escaped = $this->escapeLike($q);
        $role = $request->user()->role;
        $results = [];

        if (in_array($role, [User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT], true)) {
            $leads = ConsultationRequest::query()
                ->where(function ($w) use ($escaped) {
                    $w->whereRaw("company_name LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                        ->orWhereRaw("reference_code LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                        ->orWhereRaw("email LIKE ? ESCAPE '!'", ["%{$escaped}%"]);
                })
                ->limit(4)
                ->get(['id', 'company_name', 'reference_code']);

            foreach ($leads as $lead) {
                $results[] = [
                    'type' => 'Lead',
                    'title' => $lead->company_name,
                    'subtitle' => $lead->reference_code,
                    'href' => '/admin/leads?search='.urlencode($lead->reference_code),
                ];
            }
        }

        if (in_array($role, [User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT, User::ROLE_PROJECT_MANAGER, User::ROLE_FINANCE], true)) {
            $clients = Client::query()
                ->where(function ($w) use ($escaped) {
                    $w->whereRaw("company_name LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                        ->orWhereRaw("client_code LIKE ? ESCAPE '!'", ["%{$escaped}%"]);
                })
                ->limit(4)
                ->get(['id', 'company_name', 'client_code']);

            foreach ($clients as $client) {
                $results[] = [
                    'type' => 'Client',
                    'title' => $client->company_name,
                    'subtitle' => $client->client_code,
                    'href' => "/admin/clients/{$client->id}",
                ];
            }

            $proposals = Proposal::query()
                ->where(function ($w) use ($escaped) {
                    $w->whereRaw("proposal_number LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                        ->orWhereRaw("title LIKE ? ESCAPE '!'", ["%{$escaped}%"]);
                })
                ->limit(4)
                ->get(['id', 'proposal_number', 'title']);

            foreach ($proposals as $proposal) {
                $results[] = [
                    'type' => 'Proposal',
                    'title' => $proposal->title,
                    'subtitle' => $proposal->proposal_number,
                    'href' => "/admin/proposals/{$proposal->id}",
                ];
            }
        }

        if (in_array($role, [User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR], true)) {
            $cases = CaseStudy::query()
                ->whereRaw("title LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                ->limit(4)
                ->get(['id', 'title', 'category']);

            foreach ($cases as $cs) {
                $results[] = [
                    'type' => 'Case Study',
                    'title' => $cs->title,
                    'subtitle' => ucfirst((string) $cs->category),
                    'href' => '/admin/work',
                ];
            }

            $posts = Post::query()
                ->whereRaw("title LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                ->limit(4)
                ->get(['id', 'title', 'status']);

            foreach ($posts as $post) {
                $results[] = [
                    'type' => 'Insight',
                    'title' => $post->title,
                    'subtitle' => ucfirst((string) $post->status),
                    'href' => '/admin/insights?search='.urlencode($post->title),
                ];
            }
        }

        return response()->json(['results' => array_slice($results, 0, 14)]);
    }
}
