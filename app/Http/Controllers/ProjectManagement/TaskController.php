<?php

namespace App\Http\Controllers\ProjectManagement;

use App\Enums\Priority;
use App\Enums\TaskStatus;
use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Task;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Enum;

class TaskController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        $this->authorize('create', [Task::class, $workspace]);

        $data = $request->validate([
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'status' => ['required', new Enum(TaskStatus::class)],
            'priority' => ['required', new Enum(Priority::class)],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'due_date' => ['nullable', 'date'],
        ]);

        $maxOrder = Task::query()
            ->whereHas('project', fn ($q) => $q->where('workspace_id', $workspaceId))
            ->where('status', $data['status'])
            ->max('sort_order') ?? 0;

        Task::create(array_merge($data, [
            'created_by' => $request->user()->id,
            'sort_order' => $maxOrder + 1,
        ]));

        return back()->with('success', 'Task created.');
    }

    public function update(Request $request, Task $task): RedirectResponse
    {
        $this->authorize('update', $task);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'status' => ['required', new Enum(TaskStatus::class)],
            'priority' => ['required', new Enum(Priority::class)],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'due_date' => ['nullable', 'date'],
        ]);

        $task->update($data);

        return back()->with('success', 'Task saved.');
    }

    public function destroy(Task $task): RedirectResponse
    {
        $this->authorize('delete', $task);

        $task->delete();

        return back()->with('success', 'Task deleted.');
    }

    /**
     * Reorder tasks within a kanban column.
     *
     * @param  array{task_id: int, sort_order: int}[]  $ordered
     */
    public function reorder(Request $request): RedirectResponse
    {
        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        $workspace = Workspace::findOrFail($workspaceId);

        $this->authorize('create', [Task::class, $workspace]);

        $request->validate([
            'ordered' => ['required', 'array'],
            'ordered.*.task_id' => ['required', 'integer'],
            'ordered.*.sort_order' => ['required', 'integer'],
        ]);

        $taskIds = collect($request->input('ordered'))->pluck('task_id');

        // Ensure all tasks belong to the current workspace.
        $tasks = Task::query()
            ->whereHas('project', fn ($q) => $q->where('workspace_id', $workspaceId))
            ->whereIn('id', $taskIds)
            ->get()
            ->keyBy('id');

        foreach ($request->input('ordered') as $item) {
            $task = $tasks->get($item['task_id']);
            if ($task) {
                $task->update(['sort_order' => $item['sort_order']]);
            }
        }

        return back();
    }
}
