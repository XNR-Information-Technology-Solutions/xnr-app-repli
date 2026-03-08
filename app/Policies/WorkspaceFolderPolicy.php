<?php

namespace App\Policies;

use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceFolder;

class WorkspaceFolderPolicy
{
    public function before(User $user, string $ability): ?bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return null;
    }

    /**
     * Call as: authorize('create', [WorkspaceFolder::class, $workspace])
     */
    public function create(User $user, Workspace $workspace): bool
    {
        return $user->workspaceRole($workspace)->canCreate();
    }

    public function delete(User $user, WorkspaceFolder $folder): bool
    {
        return $user->workspaceRole($folder->workspace)->canDelete();
    }
}
