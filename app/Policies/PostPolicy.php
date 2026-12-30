<?php

namespace App\Policies;

use App\Models\Post;
use App\Models\User;

class PostPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_active && $user->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }

    public function create(User $user): bool
    {
        return $user->is_active && $user->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }

    public function update(User $user, Post $post): bool
    {
        return $user->is_active && $user->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }

    public function delete(User $user, Post $post): bool
    {
        return $user->is_active && $user->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }

    public function restore(User $user): bool
    {
        return $user->is_active && $user->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }
}
