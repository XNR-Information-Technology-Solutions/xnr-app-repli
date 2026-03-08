<?php

namespace App\Http\Controllers\ProjectManagement;

use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Task;
use App\Models\TaskComment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class TaskCommentController extends Controller
{
    public function store(Request $request, Task $task): RedirectResponse
    {
        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        abort_unless($task->project->workspace_id === $workspaceId, 403);

        $data = $request->validate([
            'body' => ['required', 'string'],
        ]);

        $task->comments()->create(array_merge($data, [
            'user_id' => $request->user()->id,
        ]));

        return back()->with('success', 'Comment added.');
    }

    public function destroy(Request $request, Task $task, TaskComment $comment): RedirectResponse
    {
        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        abort_unless($task->project->workspace_id === $workspaceId, 403);
        abort_unless($comment->task_id === $task->id, 404);
        abort_unless(
            $comment->user_id === $request->user()->id || $request->user()->isAdmin(),
            403,
        );

        $comment->delete();

        return back()->with('success', 'Comment deleted.');
    }
}
