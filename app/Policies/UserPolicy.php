<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function viewAny(User $actor): bool
    {
        return $actor->is_active && $actor->isSuperAdmin();
    }

    public function create(User $actor): bool
    {
        return $actor->is_active && $actor->isSuperAdmin();
    }

    public function update(User $actor, User $target): bool
    {
        return $actor->is_active && $actor->isSuperAdmin();
    }

    public function toggleStatus(User $actor, User $target): bool
    {
        if (! $actor->is_active || ! $actor->isSuperAdmin()) {
            return false;
        }

        // Never permit an administrator to deactivate their own account.
        if ($actor->id === $target->id && $target->is_active) {
            return false;
        }

        return true;
    }

    public function resetPassword(User $actor, User $target): bool
    {
        return $actor->is_active && $actor->isSuperAdmin();
    }
}
