<?php

namespace App\Policies;

use App\Models\TimeEntry;
use App\Models\User;
use App\Models\Workspace;

class TimeEntryPolicy
{
    /**
     * Superadmin and Admin bypass all policy checks.
     */
    public function before(User $user, string $ability): ?bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return null;
    }

    /**
     * Any workspace member can view entries.
     * Call as: authorize('viewAny', [TimeEntry::class, $workspace])
     */
    public function viewAny(User $user, Workspace $workspace): bool
    {
        return $user->workspaces()->whereKey($workspace->id)->exists();
    }

    /**
     * Any workspace member can create an entry.
     * Call as: authorize('create', [TimeEntry::class, $workspace])
     */
    public function create(User $user, Workspace $workspace): bool
    {
        return $user->workspaces()->whereKey($workspace->id)->exists();
    }

    /**
     * Owner of the entry may edit it; Managers and Editors can edit any entry.
     */
    public function update(User $user, TimeEntry $timeEntry): bool
    {
        if ($user->id === $timeEntry->user_id) {
            return true;
        }

        return $user->workspaceRole($timeEntry->workspace)->canUpdate();
    }

    /**
     * Owner of the entry may delete it; Managers can delete any entry.
     */
    public function delete(User $user, TimeEntry $timeEntry): bool
    {
        if ($user->id === $timeEntry->user_id) {
            return true;
        }

        return $user->workspaceRole($timeEntry->workspace)->canDelete();
    }
}
