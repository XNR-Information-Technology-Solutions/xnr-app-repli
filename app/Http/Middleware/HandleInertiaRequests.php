<?php

namespace App\Http\Middleware;

use App\Enums\InvitationStatus;
use App\Enums\UserRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Workspace;
use App\Models\WorkspaceInvitation;
use App\Navigation;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user(),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'currentWorkspace' => function () use ($request): ?array {
                $user = $request->user();

                if (! $user || $user->role === UserRole::Superadmin) {
                    return null;
                }

                $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

                if (! $workspaceId) {
                    return null;
                }

                $workspace = Workspace::find($workspaceId);

                return $workspace ? [
                    'id' => $workspace->id,
                    'name' => $workspace->name,
                ] : null;
            },
            'nav' => function () use ($request): array {
                $user = $request->user();

                if (! $user || $user->role === UserRole::Superadmin) {
                    return [];
                }

                $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

                if (! $workspaceId) {
                    return [];
                }

                $workspace = $user->workspaces()->with('workspacePlugins')->find($workspaceId);

                return $workspace ? Navigation::forWorkspace($workspace) : [];
            },
            'pendingInvitationsCount' => function () use ($request): int {
                $user = $request->user();

                if (! $user || $user->role === UserRole::Superadmin) {
                    return 0;
                }

                return WorkspaceInvitation::where('user_id', $user->id)
                    ->where('status', InvitationStatus::Pending->value)
                    ->count();
            },
            'workspaceCount' => function () use ($request): int {
                $user = $request->user();

                if (! $user || $user->role === UserRole::Superadmin) {
                    return 0;
                }

                return $user->workspaces()->count();
            },
            'flash' => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
            ],
        ];
    }
}
