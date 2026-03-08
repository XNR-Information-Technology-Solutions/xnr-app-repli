<?php

namespace App\Http\Controllers\Meetings;

use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\MeetingNote;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class MeetingNoteController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        $workspace ??= Workspace::findOrFail($workspaceId);

        $this->authorize('create', [MeetingNote::class, $workspace]);

        $data = $request->validate([
            'meeting_id' => ['nullable', 'integer', 'exists:meetings,id'],
            'title' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string'],
        ]);

        MeetingNote::create(array_merge($data, [
            'workspace_id' => $workspaceId,
            'created_by' => $request->user()->id,
        ]));

        return back()->with('success', 'Note created.');
    }

    public function update(Request $request, MeetingNote $note): RedirectResponse
    {
        $this->authorize('update', $note);

        $data = $request->validate([
            'meeting_id' => ['nullable', 'integer', 'exists:meetings,id'],
            'title' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string'],
        ]);

        $note->update($data);

        return back()->with('success', 'Note saved.');
    }

    public function destroy(MeetingNote $note): RedirectResponse
    {
        $this->authorize('delete', $note);

        $note->delete();

        return back()->with('success', 'Note deleted.');
    }
}
