<?php

namespace App\Policies;

use App\Models\Testimonial;
use App\Models\User;

class TestimonialPolicy
{
    public function viewAny(User $actor): bool
    {
        return $actor->is_active && $actor->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }

    public function create(User $actor): bool
    {
        return $actor->is_active && $actor->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }

    public function update(User $actor, Testimonial $testimonial): bool
    {
        return $actor->is_active && $actor->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }

    public function delete(User $actor, Testimonial $testimonial): bool
    {
        return $actor->is_active && $actor->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }

    public function restore(User $actor): bool
    {
        return $actor->is_active && $actor->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_EDITOR);
    }
}
