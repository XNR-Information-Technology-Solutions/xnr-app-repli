<?php

namespace App\Policies;

use App\Models\Contract;
use App\Models\User;
use App\Models\Workspace;

class ContractPolicy
{
    public function before(User $user, string $ability): ?bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return null;
    }

    public function create(User $user, Workspace $workspace): bool
    {
        return $user->workspaceRole($workspace)->canCreate();
    }

    public function update(User $user, Contract $contract): bool
    {
        return $user->workspaceRole($contract->workspace)->canUpdate();
    }

    public function delete(User $user, Contract $contract): bool
    {
        return $user->workspaceRole($contract->workspace)->canDelete();
    }
}
