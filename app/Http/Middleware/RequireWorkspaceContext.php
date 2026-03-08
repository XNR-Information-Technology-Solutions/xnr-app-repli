<?php

namespace App\Http\Middleware;

use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Workspace;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class RequireWorkspaceContext
{
    /**
     * Redirect dev users to the workspace picker if no workspace is selected.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        // Superadmin and Admin operate at the system level — no workspace context needed.
        if (! $user || $user->isAdmin()) {
            return $next($request);
        }

        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        if (! $workspaceId) {
            return redirect()->route('select-workspace.index');
        }

        // Verify the session workspace still exists and the user still has access.
        $workspace = $user->workspaces()->find($workspaceId);

        if (! $workspace) {
            $request->session()->forget(SelectWorkspaceController::SESSION_KEY);

            return redirect()->route('select-workspace.index');
        }

        // Make the workspace (with pivot role) available to downstream controllers and policies.
        $request->attributes->set('workspace', $workspace);

        Inertia::share(['workspace_role' => $workspace->pivot->role]);

        return $next($request);
    }
}
