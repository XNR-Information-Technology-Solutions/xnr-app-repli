<?php

namespace App\Http\Controllers\Admin;

use App\Enums\InvitationStatus;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceInvitation;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class WorkspaceInvitationController extends Controller
{
    /**
     * Send an invitation to a dev to join a workspace.
     */
    public function store(Request $request, Workspace $workspace): RedirectResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        $user = User::findOrFail($data['user_id']);

        abort_if($user->isSuperadmin(), 403, 'Cannot invite a superadmin to a workspace.');
        abort_if($workspace->users()->where('user_id', $user->id)->exists(), 422, 'User is already a member of this workspace.');

        // Replace any old declined/accepted invitation with a fresh pending one.
        // The unique constraint is now (workspace_id, user_id), so we use
        // updateOrCreate to handle all cases cleanly.
        $workspace->invitations()->updateOrCreate(
            ['user_id' => $user->id],
            ['status' => InvitationStatus::Pending->value, 'invited_by' => $request->user()->id],
        );

        return back()->with('success', 'Invitation sent.');
    }

    /**
     * Cancel a pending invitation.
     */
    public function destroy(Workspace $workspace, WorkspaceInvitation $invitation): RedirectResponse
    {
        abort_if($invitation->workspace_id !== $workspace->id, 404);
        abort_if($invitation->status !== InvitationStatus::Pending, 422, 'Only pending invitations can be cancelled.');

        $invitation->delete();

        return back()->with('success', 'Invitation cancelled.');
    }
}
