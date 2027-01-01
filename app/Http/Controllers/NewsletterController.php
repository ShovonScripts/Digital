<?php

namespace App\Http\Controllers;

use App\Mail\NewsletterConfirmMail;
use App\Models\AuditLog;
use App\Models\NewsletterSubscriber;
use App\Models\SiteSetting;
use App\Services\TelegramNotifier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class NewsletterController extends Controller
{
    public function subscribe(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:180'],
            'source_path' => ['nullable', 'string', 'max:180'],
            'website_fax' => ['nullable', 'max:0'],
        ], [
            'website_fax.max' => 'Spam submission detected.',
        ]);

        $email = strtolower(trim($validated['email']));
        $existing = NewsletterSubscriber::where('email', $email)->first();

        if ($existing && $existing->status === NewsletterSubscriber::STATUS_SUBSCRIBED) {
            return back()->with('success', 'You are already subscribed to NDC executive briefings.');
        }

        $confirmToken = Str::random(48);
        $unsubscribeToken = Str::random(48);

        NewsletterSubscriber::updateOrCreate(
            ['email' => $email],
            [
                'status' => NewsletterSubscriber::STATUS_PENDING,
                'confirm_token_hash' => hash('sha256', $confirmToken),
                'unsubscribe_token_hash' => hash('sha256', $unsubscribeToken),
                'source_path' => Str::limit((string) ($validated['source_path'] ?? '/insights'), 180, ''),
                'unsubscribed_at' => null,
                'ip_address' => $request->ip(),
            ]
        );

        try {
            Mail::to($email)->queue(new NewsletterConfirmMail(
                $email,
                $confirmToken,
                $unsubscribeToken,
                SiteSetting::getAllCached()
            ));
        } catch (\Throwable) {
            // Queue failure logged by mail/job handlers; do not enumerate or break public flow.
        }

        return back()->with('success', 'Almost done — please check your inbox to confirm your subscription.');
    }

    public function confirm(string $token): RedirectResponse
    {
        if (strlen($token) < 20) {
            return redirect('/insights')->with('error', 'Invalid or expired confirmation link.');
        }

        $subscriber = NewsletterSubscriber::where('confirm_token_hash', hash('sha256', $token))->first();
        if (! $subscriber) {
            return redirect('/insights')->with('error', 'Invalid or already-used confirmation link.');
        }

        $subscriber->update([
            'status' => NewsletterSubscriber::STATUS_SUBSCRIBED,
            'confirm_token_hash' => null,
            'confirmed_at' => now(),
            'unsubscribed_at' => null,
        ]);

        app(TelegramNotifier::class)->notifyNewsletterConfirmed($subscriber->email);

        return redirect('/insights')->with('success', 'Subscription confirmed! Thank you for joining NDC executive briefings.');
    }

    public function unsubscribe(string $token): RedirectResponse
    {
        if (strlen($token) < 20) {
            return redirect('/insights')->with('error', 'Invalid unsubscribe link.');
        }

        $subscriber = NewsletterSubscriber::where('unsubscribe_token_hash', hash('sha256', $token))->first();
        if (! $subscriber) {
            return redirect('/insights')->with('error', 'Invalid unsubscribe link.');
        }

        $subscriber->update([
            'status' => NewsletterSubscriber::STATUS_UNSUBSCRIBED,
            'confirm_token_hash' => null,
            'unsubscribed_at' => now(),
        ]);

        return redirect('/insights')->with('success', 'You have been unsubscribed from NDC briefings.');
    }

    public function adminIndex(Request $request): Response
    {
        $status = $this->queryStringParam($request, 'status', 'all');
        $search = mb_substr(trim($this->queryStringParam($request, 'search')), 0, 120);

        $query = NewsletterSubscriber::query()->latest('id');
        if (in_array($status, ['pending', 'subscribed', 'unsubscribed'], true)) {
            $query->where('status', $status);
        }
        if ($search !== '') {
            $escaped = $this->escapeLike($search);
            $query->whereRaw("email LIKE ? ESCAPE '!'", ["%{$escaped}%"]);
        }

        $countsRow = NewsletterSubscriber::query()
            ->selectRaw("COUNT(*) as total, SUM(CASE WHEN status = 'subscribed' THEN 1 ELSE 0 END) as subscribed_count, SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count, SUM(CASE WHEN status = 'unsubscribed' THEN 1 ELSE 0 END) as unsubscribed_count")
            ->first();

        return Inertia::render('Admin/Newsletter', [
            'subscribers' => $query->paginate(25)->withQueryString(),
            'filters' => ['status' => $status, 'search' => $search],
            'stats' => [
                'total' => (int) ($countsRow->total ?? 0),
                'subscribed' => (int) ($countsRow->subscribed_count ?? 0),
                'pending' => (int) ($countsRow->pending_count ?? 0),
                'unsubscribed' => (int) ($countsRow->unsubscribed_count ?? 0),
            ],
        ])->withViewData([
            'seo' => ['title' => 'Newsletter Subscribers | NDC Admin'],
        ]);
    }

    public function adminExport(Request $request): StreamedResponse
    {
        $status = $this->queryStringParam($request, 'status', 'subscribed');
        $query = NewsletterSubscriber::query()->latest('id');
        if (in_array($status, ['pending', 'subscribed', 'unsubscribed'], true)) {
            $query->where('status', $status);
        }

        $neutralize = static function (string $val): string {
            if ($val !== '' && preg_match('/^[\s]*[=+\-@\t\r]/', $val) === 1) {
                return "'".$val;
            }

            return $val;
        };

        AuditLog::record('newsletter.exported', null, ['status' => $status], $request->ip());

        return response()->streamDownload(function () use ($query, $neutralize): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Email', 'Status', 'Source', 'Confirmed At', 'Created At']);

            $query->chunkById(500, function ($rows) use ($out, $neutralize): void {
                foreach ($rows as $row) {
                    fputcsv($out, [
                        $neutralize((string) $row->email),
                        $neutralize((string) $row->status),
                        $neutralize((string) ($row->source_path ?? '')),
                        $row->confirmed_at?->toIso8601String() ?? '',
                        $row->created_at?->toIso8601String() ?? '',
                    ]);
                }
            });

            fclose($out);
        }, 'ndc-newsletter-subscribers.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Cache-Control' => 'no-store, private',
        ]);
    }

    public function adminDestroy(NewsletterSubscriber $subscriber): RedirectResponse
    {
        $subscriber->delete();
        AuditLog::record('newsletter.deleted', null, ['email_hash' => substr(hash('sha256', $subscriber->email), 0, 12)]);

        return back()->with('success', 'Subscriber removed.');
    }
}
