<?php

namespace App\Models;

use App\Notifications\AdminResetPasswordNotification;
use App\Services\PublicContentCache;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    protected static function booted(): void
    {
        static::saved(function (User $user): void {
            if ($user->wasChanged('name')) {
                DB::afterCommit(static fn () => PublicContentCache::forgetPosts());
            }
        });

        static::deleted(function (): void {
            DB::afterCommit(static fn () => PublicContentCache::forgetPosts());
        });
    }

    public const ROLE_SUPER_ADMIN = 'super_admin';

    public const ROLE_CONSULTANT = 'consultant';

    public const ROLE_PROJECT_MANAGER = 'project_manager';

    public const ROLE_FINANCE = 'finance';

    public const ROLE_EDITOR = 'editor';

    public const ROLE_CLIENT = 'client';

    /**
     * Internal NDC staff roles assignable from Team Management (/admin/users).
     */
    public const ROLES = [
        self::ROLE_SUPER_ADMIN => 'Super Admin',
        self::ROLE_CONSULTANT => 'Lead Consultant',
        self::ROLE_PROJECT_MANAGER => 'Project Manager',
        self::ROLE_FINANCE => 'Finance Manager',
        self::ROLE_EDITOR => 'Content Editor',
    ];

    public const ALL_ROLES = [
        ...self::ROLES,
        self::ROLE_CLIENT => 'Client Portal',
    ];

    /**
     * Security: role, client_id, is_active, and last_login_at are intentionally excluded
     * from $fillable to prevent privilege escalation via mass assignment.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'is_active' => 'boolean',
            'password' => 'hashed',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class, 'client_id');
    }

    public function hasRole(string ...$roles): bool
    {
        return in_array($this->role, $roles, true);
    }

    public function isSuperAdmin(): bool
    {
        return $this->role === self::ROLE_SUPER_ADMIN;
    }

    public function isClient(): bool
    {
        return $this->role === self::ROLE_CLIENT;
    }

    public function isInternalStaff(): bool
    {
        return array_key_exists($this->role, self::ROLES);
    }

    public function sendPasswordResetNotification($token): void
    {
        $this->notify(new AdminResetPasswordNotification((string) $token));
    }
}
