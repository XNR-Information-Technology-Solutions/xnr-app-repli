<?php

namespace App\Policies;

use App\Models\Proposal;
use App\Models\User;
use App\Models\Workspace;

class ProposalPolicy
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

    public function update(User $user, Proposal $proposal): bool
    {
        return $user->workspaceRole($proposal->workspace)->canUpdate();
    }

    public function delete(User $user, Proposal $proposal): bool
    {
        return $user->workspaceRole($proposal->workspace)->canDelete();
    }

    /**
     * Determine whether the user can submit a counter-proposal.
     * Only members with update access may counter-propose.
     */
    public function counterPropose(User $user, Proposal $proposal): bool
    {
        return $user->workspaceRole($proposal->workspace)->canUpdate();
    }
}
