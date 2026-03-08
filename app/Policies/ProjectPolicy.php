<?php

namespace App\Policies;

use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;

class ProjectPolicy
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
     * Determine whether the user can view any projects in a workspace.
     */
    public function viewAny(User $user, Workspace $workspace): bool
    {
        return $user->workspaces()->where('workspace_id', $workspace->id)->exists();
    }

    /**
     * Determine whether the user can view a project.
     */
    public function view(User $user, Project $project): bool
    {
        return $user->workspaces()->where('workspace_id', $project->workspace_id)->exists();
    }

    /**
     * Determine whether the user can create projects.
     * Call as: authorize('create', [Project::class, $workspace])
     */
    public function create(User $user, Workspace $workspace): bool
    {
        return $user->workspaceRole($workspace)->canCreate();
    }

    /**
     * Determine whether the user can update a project.
     */
    public function update(User $user, Project $project): bool
    {
        return $user->workspaceRole($project->workspace)->canUpdate();
    }

    /**
     * Determine whether the user can delete a project.
     */
    public function delete(User $user, Project $project): bool
    {
        return $user->workspaceRole($project->workspace)->canDelete();
    }
}
