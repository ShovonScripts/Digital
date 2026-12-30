<?php

namespace App\Policies;

use App\Models\Proposal;
use App\Models\User;

class ProposalPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_active && $user->hasRole(
            User::ROLE_SUPER_ADMIN,
            User::ROLE_CONSULTANT,
            User::ROLE_PROJECT_MANAGER,
            User::ROLE_FINANCE
        );
    }

    public function view(User $user, Proposal $proposal): bool
    {
        if (! $user->is_active) {
            return false;
        }

        if ($this->viewAny($user)) {
            return true;
        }

        return $user->isClient()
            && (int) $user->client_id === (int) $proposal->client_id
            && $proposal->status !== Proposal::STATUS_DRAFT;
    }

    public function create(User $user): bool
    {
        return $user->is_active && $user->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT);
    }

    public function update(User $user, Proposal $proposal): bool
    {
        return $user->is_active
            && $user->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT)
            && $proposal->isEditable();
    }

    public function send(User $user, Proposal $proposal): bool
    {
        return $user->is_active
            && $user->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT)
            && $proposal->isEditable();
    }

    public function cloneVersion(User $user, Proposal $proposal): bool
    {
        return $user->is_active && $user->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT);
    }

    public function delete(User $user, Proposal $proposal): bool
    {
        if (! $user->is_active) {
            return false;
        }

        if ($user->isSuperAdmin()) {
            return true;
        }

        return $user->hasRole(User::ROLE_CONSULTANT) && $proposal->isEditable();
    }

    public function respond(User $user, Proposal $proposal): bool
    {
        return $user->is_active
            && $user->isClient()
            && (int) $user->client_id === (int) $proposal->client_id
            && in_array($proposal->status, [Proposal::STATUS_SENT, Proposal::STATUS_VIEWED], true)
            && ! $proposal->isExpired();
    }
}
