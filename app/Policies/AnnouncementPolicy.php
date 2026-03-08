<?php

namespace App\Policies;

use App\Models\Announcement;
use App\Models\User;
use App\Models\Workspace;

class AnnouncementPolicy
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

    public function update(User $user, Announcement $announcement): bool
    {
        return $user->workspaceRole($announcement->workspace)->canUpdate();
    }

    public function delete(User $user, Announcement $announcement): bool
    {
        return $user->workspaceRole($announcement->workspace)->canDelete();
    }
}
