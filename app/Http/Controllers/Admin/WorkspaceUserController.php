<?php

namespace App\Http\Controllers\Admin;

use App\Enums\WorkspaceRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Enum;

class WorkspaceUserController extends Controller
{
    /**
     * Assign a dev to a workspace with a given role.
     */
    public function store(Request $request, Workspace $workspace): RedirectResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'role' => ['required', new Enum(WorkspaceRole::class)],
        ]);

        $user = User::findOrFail($data['user_id']);

        abort_if($user->isSuperadmin(), 403, 'Cannot assign a superadmin to a workspace.');

        $workspace->users()->sync([
            $user->id => ['role' => $data['role']],
        ], false);

        return back()->with('success', 'Dev assigned.');
    }

    /**
     * Update a dev's workspace role.
     */
    public function update(Request $request, Workspace $workspace, User $user): RedirectResponse
    {
        abort_if($user->isSuperadmin(), 403, 'Cannot assign a superadmin to a workspace.');

        if (! $workspace->users()->whereKey($user->id)->exists()) {
            return back()->with('error', 'User is not assigned to this workspace.');
        }

        $data = $request->validate([
            'role' => ['required', new Enum(WorkspaceRole::class)],
        ]);

        $workspace->users()->updateExistingPivot($user->id, ['role' => $data['role']]);

        return back()->with('success', 'Role updated.');
    }

    /**
     * Remove a dev from a workspace.
     */
    public function destroy(Workspace $workspace, User $user): RedirectResponse
    {
        $workspace->users()->detach($user->id);

        return back()->with('success', 'Dev removed.');
    }
}
