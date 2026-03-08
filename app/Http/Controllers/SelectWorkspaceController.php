<?php

namespace App\Http\Controllers;

use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SelectWorkspaceController extends Controller
{
    public const SESSION_KEY = 'current_workspace_id';

    /**
     * Show the workspace picker page.
     */
    public function index(Request $request): Response|RedirectResponse
    {
        $user = $request->user();
        $workspaces = $user->workspaces()->orderBy('name')->get();

        // Auto-select if only one workspace is assigned.
        if ($workspaces->count() === 1) {
            $request->session()->put(self::SESSION_KEY, $workspaces->first()->id);

            return redirect()->route('dashboard');
        }

        return Inertia::render('select-workspace', [
            'workspaces' => $workspaces->map(fn (Workspace $workspace) => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'status' => $workspace->status,
            ]),
        ]);
    }

    /**
     * Store the selected workspace in the session.
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();

        $request->validate([
            'workspace_id' => ['required', 'integer'],
        ]);

        // Ensure the user is actually assigned to this workspace.
        $workspace = $user->workspaces()->findOrFail($request->integer('workspace_id'));

        $request->session()->put(self::SESSION_KEY, $workspace->id);

        return redirect()->route('dashboard');
    }

    /**
     * Clear the current workspace from the session (switch workspace).
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->session()->forget(self::SESSION_KEY);

        return redirect()->route('select-workspace.index');
    }
}
