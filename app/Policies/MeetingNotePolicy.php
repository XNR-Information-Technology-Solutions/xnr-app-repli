<?php

namespace App\Policies;

use App\Models\MeetingNote;
use App\Models\User;
use App\Models\Workspace;

class MeetingNotePolicy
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
     * Determine whether the user can create notes.
     * Call as: authorize('create', [MeetingNote::class, $workspace])
     */
    public function create(User $user, Workspace $workspace): bool
    {
        return $user->workspaceRole($workspace)->canCreate();
    }

    /**
     * Determine whether the user can update a note.
     */
    public function update(User $user, MeetingNote $note): bool
    {
        return $user->workspaceRole($note->workspace)->canUpdate();
    }

    /**
     * Determine whether the user can delete a note.
     */
    public function delete(User $user, MeetingNote $note): bool
    {
        return $user->workspaceRole($note->workspace)->canDelete();
    }
}
