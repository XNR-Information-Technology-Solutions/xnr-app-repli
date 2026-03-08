<?php

namespace App\Policies;

use App\Models\Meeting;
use App\Models\User;
use App\Models\Workspace;

class MeetingPolicy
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
     * Determine whether the user can create meetings.
     * Call as: authorize('create', [Meeting::class, $workspace])
     */
    public function create(User $user, Workspace $workspace): bool
    {
        return $user->workspaceRole($workspace)->canCreate();
    }

    /**
     * Determine whether the user can update a meeting.
     */
    public function update(User $user, Meeting $meeting): bool
    {
        return $user->workspaceRole($meeting->workspace)->canUpdate();
    }

    /**
     * Determine whether the user can delete a meeting.
     */
    public function delete(User $user, Meeting $meeting): bool
    {
        return $user->workspaceRole($meeting->workspace)->canDelete();
    }
}
