<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Str;

class WorkspacePortalController extends Controller
{
    /**
     * Generate (or regenerate) a portal access token for the workspace.
     */
    public function generate(Workspace $workspace): RedirectResponse
    {
        $workspace->update([
            'portal_token' => Str::random(48),
        ]);

        return back()->with('success', 'Portal link generated.');
    }

    /**
     * Revoke the workspace's portal access token.
     */
    public function revoke(Workspace $workspace): RedirectResponse
    {
        $workspace->update([
            'portal_token' => null,
        ]);

        return back()->with('success', 'Portal access revoked.');
    }
}
