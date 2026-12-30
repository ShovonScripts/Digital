<?php

namespace App\Policies;

use App\Models\Client;
use App\Models\User;

class ClientPolicy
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

    public function view(User $user, Client $client): bool
    {
        if (! $user->is_active) {
            return false;
        }

        if ($user->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT, User::ROLE_FINANCE, User::ROLE_PROJECT_MANAGER)) {
            return true;
        }

        return $user->isClient() && (int) $user->client_id === (int) $client->id;
    }

    public function create(User $user): bool
    {
        return $user->is_active && $user->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT);
    }

    public function update(User $user, Client $client): bool
    {
        return $user->is_active && $user->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT);
    }

    public function delete(User $user, Client $client): bool
    {
        return $user->is_active && $user->hasRole(User::ROLE_SUPER_ADMIN);
    }

    public function restore(User $user): bool
    {
        return $user->is_active && $user->hasRole(User::ROLE_SUPER_ADMIN);
    }

    public function manageContacts(User $user, Client $client): bool
    {
        return $user->is_active && $user->hasRole(User::ROLE_SUPER_ADMIN, User::ROLE_CONSULTANT);
    }
}
