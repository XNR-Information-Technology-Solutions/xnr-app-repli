<?php

namespace App\Policies;

use App\Models\ActionItem;
use App\Models\User;
use App\Models\Workspace;

class ActionItemPolicy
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
     * Determine whether the user can create action items.
     * Call as: authorize('create', [ActionItem::class, $workspace])
     */
    public function create(User $user, Workspace $workspace): bool
    {
        return $user->workspaceRole($workspace)->canCreate();
    }

    /**
     * Determine whether the user can update an action item.
     */
    public function update(User $user, ActionItem $actionItem): bool
    {
        return $user->workspaceRole($actionItem->workspace)->canUpdate();
    }

    /**
     * Determine whether the user can delete an action item.
     */
    public function delete(User $user, ActionItem $actionItem): bool
    {
        return $user->workspaceRole($actionItem->workspace)->canDelete();
    }
}
