<?php

namespace App\Policies;

use App\Models\CaseStudy;
use App\Models\User;

class CaseStudyPolicy
{
    public function viewAny(User $actor): bool
    {
        return $actor->is_active && $actor->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }

    public function create(User $actor): bool
    {
        return $actor->is_active && $actor->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }

    public function update(User $actor, CaseStudy $caseStudy): bool
    {
        return $actor->is_active && $actor->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }

    public function delete(User $actor, CaseStudy $caseStudy): bool
    {
        return $actor->is_active && $actor->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }

    public function restore(User $actor): bool
    {
        return $actor->is_active && $actor->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }
}
