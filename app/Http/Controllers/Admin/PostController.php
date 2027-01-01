<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\BlogCategory;
use App\Models\Post;
use App\Models\User;
use App\Services\ImageOptimizer;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PostController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Post::class);

        $search = mb_substr(trim($this->queryStringParam($request, 'search')), 0, 120);
        $status = $this->queryStringParam($request, 'status', 'all');
        $showTrashed = $request->boolean('trashed');

        $query = $showTrashed
            ? Post::onlyTrashed()->with(['category:id,name,slug', 'author:id,name,role'])->latest('deleted_at')
            : Post::query()->with(['category:id,name,slug', 'author:id,name,role'])->latest('updated_at');

        if (! $showTrashed && in_array($status, Post::STATUSES, true)) {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $escaped = $this->escapeLike($search);
            $query->where(function ($q) use ($escaped) {
                $q->whereRaw("title LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("slug LIKE ? ESCAPE '!'", ["%{$escaped}%"])
                    ->orWhereRaw("excerpt LIKE ? ESCAPE '!'", ["%{$escaped}%"]);
            });
        }

        $countsRow = Post::withTrashed()
            ->selectRaw("SUM(CASE WHEN deleted_at IS NULL THEN 1 ELSE 0 END) as total, SUM(CASE WHEN deleted_at IS NULL AND status = 'draft' THEN 1 ELSE 0 END) as draft, SUM(CASE WHEN deleted_at IS NULL AND status = 'scheduled' THEN 1 ELSE 0 END) as scheduled, SUM(CASE WHEN deleted_at IS NULL AND status = 'published' THEN 1 ELSE 0 END) as published, SUM(CASE WHEN deleted_at IS NOT NULL THEN 1 ELSE 0 END) as trashed_count")
            ->first();

        $paginated = $query->paginate(12)->withQueryString();
        if (! $showTrashed) {
            $paginated->through(function (Post $post) {
                $post->setAttribute(
                    'preview_url',
                    URL::temporarySignedRoute('preview.post', now()->addDays(7), ['post' => $post->id])
                );

                return $post;
            });
        }

        return Inertia::render('Admin/Posts', [
            'posts' => $paginated,
            'categories' => BlogCategory::query()
                ->withCount('posts')
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get(),
            'authors' => User::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'role']),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'trashed' => $showTrashed,
            ],
            'counts' => [
                'all' => (int) ($countsRow->total ?? 0),
                'draft' => (int) ($countsRow->draft ?? 0),
                'scheduled' => (int) ($countsRow->scheduled ?? 0),
                'published' => (int) ($countsRow->published ?? 0),
            ],
            'trashedCount' => (int) ($countsRow->trashed_count ?? 0),
        ])->withViewData([
            'seo' => ['title' => 'Insights & Blog | NDC Admin'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', Post::class);

        $data = $this->validatePost($request);
        $data['slug'] = $this->resolveUniqueSlug((string) ($data['slug'] ?? ''), $data['title']);
        $data['tags'] = $this->normalizeTags($data['tags'] ?? null);
        $data['author_id'] = ($data['author_id'] ?? null) ?: $request->user()->id;
        $data['reading_time_minutes'] = Post::calculateReadingTime($data['content']);
        $data['published_at'] = $this->resolvePublishedAt($data['status'], $data['published_at'] ?? null);

        $newImageRelPath = null;
        if ($request->hasFile('featured_image')) {
            $data['featured_image_path'] = ImageOptimizer::storeOptimized(
                $request->file('featured_image'),
                'uploads/insights',
                1400,
                84,
                deferVariants: true,
                errorKey: 'featured_image'
            );
            $newImageRelPath = Str::after($data['featured_image_path'], '/storage/');
        }

        unset($data['featured_image'], $data['remove_featured_image']);

        try {
            $created = DB::transaction(function () use ($data) {
                $post = Post::create($data);
                AuditLog::record('post.created', $post, [
                    'title' => $post->title,
                    'slug' => $post->slug,
                    'status' => $post->status,
                ]);

                return $post;
            });
        } catch (\Throwable $e) {
            if ($newImageRelPath) {
                ImageOptimizer::deleteWithVariants($newImageRelPath);
            }
            throw $e;
        }

        return back()->with('success', "Article \"{$created->title}\" created.");
    }

    public function update(Request $request, Post $post): RedirectResponse
    {
        Gate::authorize('update', $post);

        $data = $this->validatePost($request, $post->id);
        $data['slug'] = $this->resolveUniqueSlug((string) ($data['slug'] ?? ''), $data['title'], $post->id);
        $data['tags'] = $this->normalizeTags($data['tags'] ?? null);
        $data['author_id'] = ($data['author_id'] ?? null) ?: $request->user()->id;
        $data['reading_time_minutes'] = Post::calculateReadingTime($data['content']);
        $data['published_at'] = $this->resolvePublishedAt(
            $data['status'],
            $data['published_at'] ?? null,
            $post->published_at
        );

        $oldImageToDelete = null;
        $newImageRelPath = null;

        if ($request->hasFile('featured_image')) {
            $newPath = ImageOptimizer::storeOptimized(
                $request->file('featured_image'),
                'uploads/insights',
                1400,
                84,
                deferVariants: true,
                errorKey: 'featured_image'
            );
            $newImageRelPath = Str::after($newPath, '/storage/');
            $oldImageToDelete = $this->extractSafeUploadedPath($post->featured_image_path);
            $data['featured_image_path'] = $newPath;
        } elseif ($request->boolean('remove_featured_image')) {
            $oldImageToDelete = $this->extractSafeUploadedPath($post->featured_image_path);
            $data['featured_image_path'] = null;
        }

        unset($data['featured_image'], $data['remove_featured_image']);

        try {
            DB::transaction(function () use ($post, $data) {
                $post->update($data);
                AuditLog::record('post.updated', $post, [
                    'title' => $post->title,
                    'slug' => $post->slug,
                    'status' => $post->status,
                ]);
            });
        } catch (\Throwable $e) {
            if ($newImageRelPath) {
                ImageOptimizer::deleteWithVariants($newImageRelPath);
            }
            throw $e;
        }

        if ($oldImageToDelete) {
            ImageOptimizer::deleteWithVariants($oldImageToDelete);
        }

        return back()->with('success', "Article \"{$post->title}\" updated.");
    }

    public function destroy(Post $post): RedirectResponse
    {
        Gate::authorize('delete', $post);

        DB::transaction(function () use ($post) {
            $title = $post->title;
            $post->delete();
            AuditLog::record('post.deleted', $post, ['title' => $title]);
        });

        return back()->with('success', 'Article moved to archive.');
    }

    public function restore(int $id): RedirectResponse
    {
        Gate::authorize('restore', Post::class);

        $post = Post::onlyTrashed()->findOrFail($id);

        DB::transaction(function () use ($post) {
            $post->restore();
            AuditLog::record('post.restored', $post, ['title' => $post->title]);
        });

        return back()->with('success', "Article \"{$post->title}\" restored.");
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        Gate::authorize('create', Post::class);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:500'],
        ]);

        $baseSlug = Str::slug($validated['name']) ?: 'category';
        $takenSlugs = BlogCategory::query()
            ->where(function ($q) use ($baseSlug) {
                $q->where('slug', $baseSlug)->orWhere('slug', 'like', $baseSlug.'-%');
            })
            ->pluck('slug')
            ->flip();

        $slug = $baseSlug;
        $counter = 2;
        while ($takenSlugs->has($slug)) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        $category = DB::transaction(function () use ($validated, $slug) {
            $cat = BlogCategory::create([
                'name' => $validated['name'],
                'slug' => $slug,
                'description' => $validated['description'] ?? null,
                'sort_order' => (int) ($validated['sort_order'] ?? 0),
            ]);

            AuditLog::record('blog_category.created', $cat, [
                'name' => $cat->name,
                'slug' => $cat->slug,
            ]);

            return $cat;
        });

        return back()->with('success', "Category \"{$category->name}\" created.");
    }

    public function destroyCategory(BlogCategory $category): RedirectResponse
    {
        Gate::authorize('create', Post::class);

        DB::transaction(function () use ($category) {
            $name = $category->name;
            $category->delete();
            AuditLog::record('blog_category.deleted', $category, ['name' => $name]);
        });

        return back()->with('success', 'Category removed.');
    }

    private function validatePost(Request $request, ?int $ignoreId = null): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'slug' => [
                'nullable',
                'string',
                'max:180',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('posts', 'slug')->ignore($ignoreId),
            ],
            'excerpt' => ['required', 'string', 'max:400'],
            'content' => ['required', 'string', 'min:30', 'max:150000'],
            'category_id' => ['nullable', 'integer', 'exists:blog_categories,id'],
            'author_id' => ['nullable', 'integer', Rule::exists('users', 'id')->where('is_active', true)],
            'author_title' => ['nullable', 'string', 'max:120'],
            'tags' => ['nullable'],
            'status' => ['required', Rule::in(Post::STATUSES)],
            'published_at' => ['required_if:status,scheduled', 'nullable', 'date'],
            'seo_title' => ['nullable', 'string', 'max:180'],
            'seo_description' => ['nullable', 'string', 'max:320'],
            'canonical_url' => ['nullable', 'url:http,https', 'max:255'],
            'featured_image' => [
                'nullable',
                'file',
                'mimes:jpg,jpeg,png,webp',
                'mimetypes:image/jpeg,image/png,image/webp',
                'max:4096',
            ],
            'remove_featured_image' => ['nullable', 'boolean'],
        ]);
    }

    private function resolveUniqueSlug(string $requestedSlug, string $title, ?int $ignoreId = null): string
    {
        $base = Str::slug($requestedSlug !== '' ? $requestedSlug : $title) ?: 'article';
        $base = rtrim(Str::limit($base, 165, ''), '-') ?: 'article';
        $taken = Post::withTrashed()
            ->where(function ($q) use ($base) {
                $q->where('slug', $base)->orWhere('slug', 'like', $base.'-%');
            })
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->pluck('slug')
            ->flip();

        $candidate = $base;
        $counter = 2;

        while ($taken->has($candidate)) {
            $candidate = "{$base}-{$counter}";
            $counter++;
        }

        return $candidate;
    }

    private function normalizeTags(mixed $raw): array
    {
        $items = is_array($raw)
            ? $raw
            : (is_string($raw) ? explode(',', $raw) : []);

        return collect($items)
            ->filter(fn ($v) => is_string($v))
            ->map(fn ($v) => Str::limit(trim($v), 40, ''))
            ->filter(fn ($v) => $v !== '')
            ->unique(fn ($v) => Str::lower($v))
            ->take(10)
            ->values()
            ->all();
    }

    private function resolvePublishedAt(string $status, mixed $rawDate, ?Carbon $existing = null): ?Carbon
    {
        if (is_string($rawDate) && trim($rawDate) !== '') {
            return Carbon::parse($rawDate);
        }

        if ($status === Post::STATUS_PUBLISHED) {
            return $existing ?? now();
        }

        return null;
    }

    private function extractSafeUploadedPath(?string $path): ?string
    {
        if ($path && preg_match('#^/storage/uploads/insights/[A-Za-z0-9_-]+\.webp$#', $path)) {
            return Str::after($path, '/storage/');
        }

        return null;
    }
}
