<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SetPortalExpiryRequest;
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
            'portal_token_expires_at' => null,
        ]);

        return back()->with('success', 'Portal link generated.');
    }

    /**
     * Set or clear the expiry date on an existing portal token.
     */
    public function setExpiry(SetPortalExpiryRequest $request, Workspace $workspace): RedirectResponse
    {
        $workspace->update([
            'portal_token_expires_at' => $request->validated('expires_at'),
        ]);

        return back()->with('success', 'Portal expiry updated.');
    }

    /**
     * Revoke the workspace's portal access token.
     */
    public function revoke(Workspace $workspace): RedirectResponse
    {
        $workspace->update([
            'portal_token' => null,
            'portal_token_expires_at' => null,
        ]);

        return back()->with('success', 'Portal access revoked.');
    }
}
