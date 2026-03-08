<?php

namespace App\Http\Controllers\Admin;

use App\Enums\Integration;
use App\Enums\IntegrationCategory;
use App\Enums\InvitationStatus;
use App\Enums\Tool;
use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\User;
use App\Models\Workspace;
use App\ResourceDefinitions\Admin\WorkspaceDefinition;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WorkspaceController extends Controller
{
    /**
     * List all workspaces.
     */
    public function index(Request $request): Response
    {
        $definition = WorkspaceDefinition::make();

        $query = Workspace::query()->withCount('users as dev_count');

        $definition->applyIndexQuery($query, $request);

        $data = $query
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Workspace $workspace) => [
                'id' => $workspace->id,
                'slug' => $workspace->slug,
                'name' => $workspace->name,
                'status' => $workspace->status,
                'dev_count' => $workspace->dev_count,
            ]);

        $resource = array_merge($definition->toIndex(), [
            'showUrl' => urldecode(route('admin.workspaces.show', ['workspace' => ':slug'])),
        ]);

        $activeFilters = array_merge(
            $request->only('search'),
            collect($request->input('filter', []))
                ->mapWithKeys(fn ($value, $key) => ["filter[{$key}]" => $value])
                ->all(),
        );

        return Inertia::render('admin/workspaces/index', [
            'resource' => $resource,
            'data' => $data,
            'filters' => array_filter($activeFilters, fn ($v) => filled($v)),
            'sort' => $request->input('sort'),
            'direction' => $request->input('direction', 'asc'),
            'clients' => Client::query()
                ->orderBy('name')
                ->get(['id', 'name', 'slug']),
            'devs' => User::query()
                ->where('role', '!=', 'superadmin')
                ->orderBy('name')
                ->get(['id', 'name', 'email']),
        ]);
    }

    /**
     * Show the workspace detail + assigned devs.
     */
    public function show(Workspace $workspace): Response
    {
        $workspace->load(['users', 'workspaceTools', 'invitations', 'integrations']);

        $pendingInvitations = $workspace->invitations
            ->where('status', InvitationStatus::Pending->value)
            ->keyBy('user_id');

        // All non-superadmin users, each with their relationship status.
        $allDevs = User::query()
            ->where('role', '!=', 'superadmin')
            ->orderBy('name')
            ->get()
            ->map(function (User $user) use ($workspace, $pendingInvitations) {
                if ($workspace->users->contains($user->id)) {
                    $status = 'assigned';
                    $invitationId = null;
                } elseif ($pendingInvitations->has($user->id)) {
                    $status = 'pending';
                    $invitationId = $pendingInvitations->get($user->id)->id;
                } else {
                    $status = 'none';
                    $invitationId = null;
                }

                return [
                    'id' => $user->id,
                    'slug' => $user->slug,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'workspace_role' => $status === 'assigned'
                        ? ($workspace->users->find($user->id)?->pivot->role ?? 'viewer')
                        : null,
                    'status' => $status,
                    'invitation_id' => $invitationId,
                ];
            });

        $enabledTools = $workspace->enabledTools()->map(fn ($p) => $p->value)->values();

        $toolRecords = $workspace->workspaceTools->keyBy(fn ($p) => $p->tool->value);

        $allTools = collect(Tool::cases())->map(fn (Tool $tool) => [
            'key' => $tool->value,
            'label' => $tool->label(),
            'description' => $tool->description(),
            'icon' => $tool->icon(),
            'enabled' => $enabledTools->contains($tool->value),
            'available_tabs' => $tool->availableTabs(),
            'portal_role' => $toolRecords->has($tool->value)
                ? ($toolRecords->get($tool->value)->portal_role?->value ?? 'viewer')
                : 'viewer',
            'tabs' => $toolRecords->has($tool->value) && ! empty($toolRecords->get($tool->value)->tabs)
                ? $toolRecords->get($tool->value)->tabs
                : $tool->availableTabs(),
        ]);

        $integrationRecords = $workspace->integrations->keyBy(fn ($r) => $r->integration->value);

        $allIntegrations = collect(IntegrationCategory::cases())->map(fn (IntegrationCategory $category) => [
            'key' => $category->value,
            'label' => $category->label(),
            'description' => $category->description(),
            'integrations' => collect(Integration::cases())
                ->filter(fn (Integration $integration) => $integration->category() === $category)
                ->map(fn (Integration $integration) => [
                    'key' => $integration->value,
                    'label' => $integration->label(),
                    'description' => $integration->description(),
                    'icon' => $integration->icon(),
                    'enabled' => $integrationRecords->has($integration->value),
                    'is_active' => $integrationRecords->has($integration->value)
                        ? (bool) $integrationRecords->get($integration->value)->is_active
                        : false,
                    'config_fields' => $integration->configFields(),
                    'config' => $integrationRecords->has($integration->value)
                        ? ($integrationRecords->get($integration->value)->config ?? [])
                        : [],
                ])
                ->values()
                ->all(),
        ]);

        return Inertia::render('admin/workspaces/show', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'slug' => $workspace->slug,
                'status' => $workspace->status,
                'portal_token' => $workspace->portal_token,
                'portal_url' => $workspace->portal_token
                    ? route('portal.enter', ['token' => $workspace->portal_token])
                    : null,
                'portal_token_expires_at' => $workspace->portal_token_expires_at?->toIso8601String(),
            ],
            'devs' => $allDevs,
            'tools' => $allTools,
            'integrations' => $allIntegrations,
        ]);
    }

    /**
     * Store a new workspace.
     */
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'client_id' => ['nullable', 'exists:clients,id'],
            'name' => ['required', 'string', 'max:255'],
            'dev_ids' => ['nullable', 'array'],
            'dev_ids.*' => ['exists:users,id'],
        ]);

        $devIds = $data['dev_ids'] ?? [];
        unset($data['dev_ids']);

        $data['status'] = 'active';

        $workspace = Workspace::create($data);

        if (! empty($devIds)) {
            $workspace->users()->syncWithoutDetaching($devIds);
        }

        return redirect()->route('admin.workspaces.index')->with('success', 'Workspace created.');
    }

    /**
     * Update a workspace.
     */
    public function update(Request $request, Workspace $workspace): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'status' => ['required', 'in:active,inactive'],
        ]);

        $workspace->update($data);

        return back()->with('success', 'Workspace saved.');
    }

    /**
     * Delete a workspace.
     */
    public function destroy(Workspace $workspace): RedirectResponse
    {
        $workspace->delete();

        return redirect()->route('admin.workspaces.index')->with('success', 'Workspace deleted.');
    }
}
