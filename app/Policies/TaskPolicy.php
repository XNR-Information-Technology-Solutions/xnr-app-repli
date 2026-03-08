<?php

namespace App\Policies;

use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;

class TaskPolicy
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
     * Determine whether the user can view any tasks in a workspace.
     */
    public function viewAny(User $user, Workspace $workspace): bool
    {
        return $user->workspaces()->where('workspace_id', $workspace->id)->exists();
    }

    /**
     * Determine whether the user can view a task.
     */
    public function view(User $user, Task $task): bool
    {
        return $user->workspaces()->where('workspace_id', $task->project->workspace_id)->exists();
    }

    /**
     * Determine whether the user can create tasks.
     * Call as: authorize('create', [Task::class, $workspace])
     */
    public function create(User $user, Workspace $workspace): bool
    {
        return $user->workspaceRole($workspace)->canCreate();
    }

    /**
     * Determine whether the user can update a task.
     */
    public function update(User $user, Task $task): bool
    {
        return $user->workspaceRole($task->project->workspace)->canUpdate();
    }

    /**
     * Determine whether the user can delete a task.
     */
    public function delete(User $user, Task $task): bool
    {
        return $user->workspaceRole($task->project->workspace)->canDelete();
    }
}
