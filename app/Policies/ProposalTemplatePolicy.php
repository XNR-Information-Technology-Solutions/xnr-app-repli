<?php

namespace App\Policies;

use App\Models\ProposalTemplate;
use App\Models\User;
use App\Models\Workspace;

class ProposalTemplatePolicy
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

    public function update(User $user, ProposalTemplate $template): bool
    {
        return $user->workspaceRole($template->workspace)->canUpdate();
    }

    public function delete(User $user, ProposalTemplate $template): bool
    {
        return $user->workspaceRole($template->workspace)->canDelete();
    }
}
