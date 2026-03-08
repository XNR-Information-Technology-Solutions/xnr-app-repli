<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\ResourceDefinitions\Admin\UserDefinition;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    /**
     * List all non-superadmin user accounts.
     */
    public function index(Request $request): Response
    {
        $definition = UserDefinition::make();

        $query = User::query()->where('role', '!=', 'superadmin');

        $definition->applyIndexQuery($query, $request);

        $data = $query
            ->paginate(15)
            ->withQueryString()
            ->through(fn (User $user) => [
                'id' => $user->id,
                'slug' => $user->slug,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ]);

        $resource = array_merge($definition->toIndex(), [
            'showUrl' => urldecode(route('admin.users.show', ['user' => ':slug'])),
        ]);

        $activeFilters = array_merge(
            $request->only('search'),
            collect($request->input('filter', []))
                ->mapWithKeys(fn ($value, $key) => ["filter[{$key}]" => $value])
                ->all(),
        );

        return Inertia::render('admin/users/index', [
            'resource' => $resource,
            'data' => $data,
            'filters' => array_filter($activeFilters, fn ($v) => filled($v)),
            'sort' => $request->input('sort'),
            'direction' => $request->input('direction', 'asc'),
        ]);
    }

    /**
     * Show a single user account.
     */
    public function show(User $user): Response
    {
        abort_if($user->isSuperadmin(), 403);

        $user->load('workspaces.workspacePlugins');

        return Inertia::render('admin/users/show', [
            'member' => [
                'id' => $user->id,
                'slug' => $user->slug,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
            'workspaces' => $user->workspaces->map(fn ($workspace) => [
                'id' => $workspace->id,
                'slug' => $workspace->slug,
                'name' => $workspace->name,
                'status' => $workspace->status,
                'plugin_count' => $workspace->workspacePlugins->count(),
            ]),
        ]);
    }
}
