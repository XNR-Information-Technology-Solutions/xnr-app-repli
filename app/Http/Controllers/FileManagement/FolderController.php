<?php

namespace App\Http\Controllers\FileManagement;

use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Workspace;
use App\Models\WorkspaceFolder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class FolderController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);
        $workspace ??= Workspace::findOrFail($workspaceId);

        $this->authorize('create', [WorkspaceFolder::class, $workspace]);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'parent_id' => ['nullable', 'integer', 'exists:workspace_folders,id'],
        ]);

        WorkspaceFolder::create(array_merge($data, [
            'workspace_id' => $workspaceId,
            'created_by' => $request->user()->id,
        ]));

        return back()->with('success', 'Folder created.');
    }

    public function destroy(WorkspaceFolder $workspaceFolder): RedirectResponse
    {
        $this->authorize('delete', $workspaceFolder);

        $workspaceFolder->delete();

        return back()->with('success', 'Folder deleted.');
    }
}
