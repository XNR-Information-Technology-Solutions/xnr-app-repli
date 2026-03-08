<?php

namespace App\Http\Controllers\Communication;

use App\Enums\AnnouncementStatus;
use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Announcement;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class AnnouncementController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);
        $workspace ??= Workspace::findOrFail($workspaceId);

        $this->authorize('create', [Announcement::class, $workspace]);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'content' => ['nullable', 'string'],
            'status' => ['nullable', 'string', 'in:draft,published'],
        ]);

        $record = Announcement::create(array_merge($data, [
            'workspace_id' => $workspaceId,
            'created_by' => $request->user()->id,
            'status' => $data['status'] ?? AnnouncementStatus::Draft->value,
        ]));

        if ($record->status === AnnouncementStatus::Published && ! $record->published_at) {
            $record->update(['published_at' => now()]);
        }

        return back()->with('success', 'Announcement created.');
    }

    public function update(Request $request, Announcement $announcement): RedirectResponse
    {
        $this->authorize('update', $announcement);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'content' => ['nullable', 'string'],
            'status' => ['nullable', 'string', 'in:draft,published'],
        ]);

        if (isset($data['status']) && $data['status'] === AnnouncementStatus::Published->value && $announcement->status !== AnnouncementStatus::Published) {
            $data['published_at'] = now();
        }

        $announcement->update($data);

        return back()->with('success', 'Announcement saved.');
    }

    public function destroy(Announcement $announcement): RedirectResponse
    {
        $this->authorize('delete', $announcement);

        $announcement->delete();

        return back()->with('success', 'Announcement deleted.');
    }
}
