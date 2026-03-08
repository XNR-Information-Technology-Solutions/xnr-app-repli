<?php

namespace App\Http\Controllers\Portal;

use App\Http\Controllers\Controller;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PortalController extends Controller
{
    /**
     * Authenticate via workspace portal token and start a portal session.
     */
    public function enter(Request $request, string $token): RedirectResponse
    {
        $workspace = Workspace::where('portal_token', $token)->firstOrFail();

        abort_unless($workspace->isActive(), 403, 'This workspace portal is not available.');

        if ($workspace->portal_token_expires_at && $workspace->portal_token_expires_at->isPast()) {
            return redirect()->route('portal.expired');
        }

        $request->session()->put('portal_workspace_id', $workspace->id);
        $request->session()->regenerate();

        return redirect()->route('portal.dashboard');
    }

    /**
     * Show the portal home dashboard (placeholder patterns, same as dev dashboard).
     */
    public function dashboard(): Response
    {
        return Inertia::render('portal/dashboard');
    }

    /**
     * End the portal session.
     */
    public function leave(Request $request): RedirectResponse
    {
        $request->session()->forget('portal_workspace_id');

        return redirect()->route('portal.left');
    }

    /**
     * Confirmation page shown after leaving the portal.
     */
    public function left(): Response
    {
        return Inertia::render('portal/left');
    }
}
