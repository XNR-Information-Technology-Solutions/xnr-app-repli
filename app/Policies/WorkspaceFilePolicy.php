<?php

namespace App\Policies;

use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceFile;

class WorkspaceFilePolicy
{
    public function before(User $user, string $ability): ?bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return null;
    }

    /**
     * Call as: authorize('create', [WorkspaceFile::class, $workspace])
     */
    public function create(User $user, Workspace $workspace): bool
    {
        return $user->workspaceRole($workspace)->canCreate();
    }

    public function update(User $user, WorkspaceFile $file): bool
    {
        return $user->workspaceRole($file->workspace)->canUpdate();
    }

    public function delete(User $user, WorkspaceFile $file): bool
    {
        return $user->workspaceRole($file->workspace)->canDelete();
    }

    public function download(User $user, WorkspaceFile $file): bool
    {
        return $user->workspaces()->where('workspace_id', $file->workspace_id)->exists();
    }
}
