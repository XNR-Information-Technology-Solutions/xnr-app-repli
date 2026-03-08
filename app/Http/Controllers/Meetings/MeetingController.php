<?php

namespace App\Http\Controllers\Meetings;

use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Meeting;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class MeetingController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        $workspace ??= Workspace::findOrFail($workspaceId);

        $this->authorize('create', [Meeting::class, $workspace]);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'scheduled_at' => ['required', 'date'],
            'duration_minutes' => ['nullable', 'integer', 'min:1', 'max:1440'],
        ]);

        Meeting::create(array_merge($data, [
            'workspace_id' => $workspaceId,
            'created_by' => $request->user()->id,
        ]));

        return back()->with('success', 'Meeting created.');
    }

    public function update(Request $request, Meeting $meeting): RedirectResponse
    {
        $this->authorize('update', $meeting);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'scheduled_at' => ['required', 'date'],
            'duration_minutes' => ['nullable', 'integer', 'min:1', 'max:1440'],
        ]);

        $meeting->update($data);

        return back()->with('success', 'Meeting saved.');
    }

    public function destroy(Meeting $meeting): RedirectResponse
    {
        $this->authorize('delete', $meeting);

        $meeting->delete();

        return back()->with('success', 'Meeting deleted.');
    }
}
