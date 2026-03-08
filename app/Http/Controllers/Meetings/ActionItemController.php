<?php

namespace App\Http\Controllers\Meetings;

use App\Enums\ActionItemStatus;
use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\ActionItem;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Enum;

class ActionItemController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        $workspace ??= Workspace::findOrFail($workspaceId);

        $this->authorize('create', [ActionItem::class, $workspace]);

        $data = $request->validate([
            'meeting_id' => ['nullable', 'integer', 'exists:meetings,id'],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'status' => ['required', new Enum(ActionItemStatus::class)],
            'due_date' => ['nullable', 'date'],
        ]);

        ActionItem::create(array_merge($data, [
            'workspace_id' => $workspaceId,
            'created_by' => $request->user()->id,
            'completed_at' => ActionItemStatus::from($data['status']) === ActionItemStatus::Done ? now() : null,
        ]));

        return back()->with('success', 'Action item created.');
    }

    public function update(Request $request, ActionItem $actionItem): RedirectResponse
    {
        $this->authorize('update', $actionItem);

        $data = $request->validate([
            'meeting_id' => ['nullable', 'integer', 'exists:meetings,id'],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'status' => ['required', new Enum(ActionItemStatus::class)],
            'due_date' => ['nullable', 'date'],
        ]);

        $wasNotDone = $actionItem->status !== ActionItemStatus::Done;
        $isNowDone = ActionItemStatus::from($data['status']) === ActionItemStatus::Done;

        $data['completed_at'] = ($wasNotDone && $isNowDone) ? now() : ($isNowDone ? $actionItem->completed_at : null);

        $actionItem->update($data);

        return back()->with('success', 'Action item saved.');
    }

    public function destroy(ActionItem $actionItem): RedirectResponse
    {
        $this->authorize('delete', $actionItem);

        $actionItem->delete();

        return back()->with('success', 'Action item deleted.');
    }
}
