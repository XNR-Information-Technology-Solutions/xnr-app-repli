<?php

namespace App\Http\Middleware;

use App\Models\Workspace;
use App\Navigation;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class RequirePortalAccess
{
    public function handle(Request $request, Closure $next): Response
    {
        $workspaceId = $request->session()->get('portal_workspace_id');

        if (! $workspaceId) {
            abort(403, 'Portal access required.');
        }

        $workspace = Workspace::with(['client', 'workspaceTools'])->find($workspaceId);

        if (! $workspace) {
            $request->session()->forget('portal_workspace_id');
            abort(403, 'Portal access required.');
        }

        if ($workspace->portal_token_expires_at && $workspace->portal_token_expires_at->isPast()) {
            $request->session()->forget('portal_workspace_id');

            return redirect()->route('portal.expired');
        }

        $request->attributes->set('portal_workspace', $workspace);

        Inertia::share([
            'portal_client_name' => $workspace->client?->name ?? $workspace->name,
            'portal_nav' => Navigation::forPortal($workspace),
        ]);

        return $next($request);
    }
}
