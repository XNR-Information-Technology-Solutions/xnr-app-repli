<?php

namespace App\Http\Controllers;

use App\Enums\InvitationStatus;
use App\Models\WorkspaceInvitation;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InvitationController extends Controller
{
    /**
     * Show all pending invitations for the authenticated dev.
     */
    public function index(Request $request): Response
    {
        $invitations = WorkspaceInvitation::query()
            ->where('user_id', $request->user()->id)
            ->where('status', InvitationStatus::Pending->value)
            ->with('workspace')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(fn (WorkspaceInvitation $invitation) => [
                'id' => $invitation->id,
                'workspace' => [
                    'id' => $invitation->workspace->id,
                    'name' => $invitation->workspace->name,
                    'status' => $invitation->workspace->status,
                ],
                'invited_at' => $invitation->created_at->diffForHumans(),
            ]);

        return Inertia::render('invitations/index', [
            'invitations' => $invitations,
        ]);
    }

    /**
     * Accept a pending invitation.
     */
    public function accept(Request $request, WorkspaceInvitation $invitation): RedirectResponse
    {
        abort_if($invitation->user_id !== $request->user()->id, 403);
        abort_if($invitation->status !== InvitationStatus::Pending, 422, 'This invitation is no longer pending.');

        $invitation->update([
            'status' => InvitationStatus::Accepted->value,
            'accepted_at' => now(),
        ]);

        // Assign the dev to the workspace so they can select it.
        $invitation->workspace->users()->syncWithoutDetaching([$invitation->user_id]);

        return back()->with('success', 'Invitation accepted.');
    }

    /**
     * Decline a pending invitation.
     */
    public function decline(Request $request, WorkspaceInvitation $invitation): RedirectResponse
    {
        abort_if($invitation->user_id !== $request->user()->id, 403);
        abort_if($invitation->status !== InvitationStatus::Pending, 422, 'This invitation is no longer pending.');

        $invitation->update(['status' => InvitationStatus::Declined->value]);

        return back()->with('success', 'Invitation declined.');
    }
}
