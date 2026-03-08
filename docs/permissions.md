# Permissions

The application uses two layers of permissions: a global role on the user record and a workspace-scoped role on the `workspace_user` pivot. They work together to determine what any given dev can do inside a workspace.

---

## Layer 1 — Global Role (`users.role`)

Every user has one global role. It is set at account creation and is not changeable by the user themselves.

| Role | Value | What it means |
|---|---|---|
| Superadmin | `superadmin` | Full system access. Manages workspaces, plugins, clients, and users. Bypasses all workspace-level policies. |
| Admin | `admin` | Same system-level bypass as Superadmin. Intended for internal staff who need full access without managing the system itself. |
| User | `user` | Standard dev. Access is limited to workspaces they have been assigned to. All workspace-level policies apply. |

```php
$user->isSuperadmin(); // bool
$user->isAdmin();      // true for both Superadmin and Admin
```

`isAdmin()` is the single check used by all policy `before()` hooks — both Superadmin and Admin bypass workspace policies.

---

## Layer 2 — Workspace Role (`workspace_user.role`)

When a dev is assigned to a workspace (either by a superadmin directly or by accepting an invitation), they are given a workspace role. This role lives on the `workspace_user` pivot and is independent per workspace — the same dev can be a Manager in one workspace and a Viewer in another.

### `WorkspaceRole` enum

```php
App\Enums\WorkspaceRole
```

| Case | Value | Can create | Can update | Can delete |
|---|---|---|---|---|
| `Manager` | `manager` | Yes | Yes | Yes |
| `Editor` | `editor` | Yes | Yes | No |
| `Viewer` | `viewer` | No | No | No |

```php
$role = $user->workspaceRole($workspace); // WorkspaceRole

$role->canCreate(); // bool
$role->canUpdate(); // bool
$role->canDelete(); // bool
```

The `User::workspaceRole(Workspace $workspace): WorkspaceRole` helper reads from the pivot. If for any reason the pivot row is missing a role, it defaults to `Viewer`.

---

## How the Two Layers Interact

```
Request hits a controller method (e.g. ProjectController::store)
  → $this->authorize('create', [Project::class, $workspace])
  → Framework calls ProjectPolicy::before()
      → if $user->isAdmin() → return true (bypass, full access)
      → otherwise → return null (continue to policy method)
  → Framework calls ProjectPolicy::create()
      → checks $user->workspaceRole($workspace)->canCreate()
```

The `before()` hook short-circuits all checks for Superadmin and Admin. Regular users (`role = user`) always go through the workspace role check.

---

## Policies

### `ProjectPolicy`

| Ability | Superadmin/Admin | Regular user logic |
|---|---|---|
| `viewAny` | Bypass | Must be assigned to the workspace |
| `view` | Bypass | Must be assigned to the workspace that owns the project |
| `create` | Bypass | `workspaceRole($workspace)->canCreate()` |
| `update` | Bypass | `workspaceRole($project->workspace)->canUpdate()` |
| `delete` | Bypass | `workspaceRole($project->workspace)->canDelete()` |

Calling convention for `create` (workspace is not yet available from the model):

```php
$this->authorize('create', [Project::class, $workspace]);
```

For `update` and `delete` (workspace is resolved from the model):

```php
$this->authorize('update', $project);
$this->authorize('delete', $project);
```

### `TaskPolicy`

Identical structure to `ProjectPolicy`. `Task` resolves its workspace through `$task->project->workspace`.

| Ability | Superadmin/Admin | Regular user logic |
|---|---|---|
| `viewAny` | Bypass | Must be assigned to the workspace |
| `view` | Bypass | Must be assigned to the workspace that owns the task's project |
| `create` | Bypass | `workspaceRole($workspace)->canCreate()` |
| `update` | Bypass | `workspaceRole($task->project->workspace)->canUpdate()` |
| `delete` | Bypass | `workspaceRole($task->project->workspace)->canDelete()` |

---

## Middleware — `RequireWorkspaceContext`

Registered as `workspace` in `bootstrap/app.php`. Applied to all routes that require an active workspace selection.

When a regular user hits a workspace-protected route:

1. Reads `current_workspace_id` from the session.
2. Verifies the workspace exists and the user is still assigned to it.
3. Sets the workspace (with its pivot data, including `role`) as a request attribute: `$request->attributes->get('workspace')`.
4. Shares `workspace_role` as an Inertia prop — available as `page.props.workspace_role` in every workspace-protected page.

Superadmins and Admins skip all of this — the middleware calls `$next($request)` immediately.

---

## `usePermissions` Hook and `PermissionProvider`

All permission checks in page components go through a two-part system: a provider set once at the page level, and pre-wired components or a context hook used throughout the tree. **Never pass `readOnly` or `workspace_role` through component props** — the context handles distribution.

### Setup — wrap the page once

```tsx
import { PermissionProvider } from '@/components/permission-provider';

// Dev page — no argument needed; provider reads workspace_role from shared Inertia props
export default function MyPlugin({ tabs }: Props) {
    return (
        <PermissionProvider>
            <PluginLayout ...>{renderTab}</PluginLayout>
        </PermissionProvider>
    );
}

// Portal page — pass the readOnly prop from PortalPluginController
export default function MyPlugin({ tabs, readOnly }: Props) {
    return (
        <PermissionProvider readOnly={readOnly}>
            <PluginLayout ...>{renderTab}</PluginLayout>
        </PermissionProvider>
    );
}
```

### Pre-wired button components

Import from `@/components/permission-provider`. These render `null` automatically when the user lacks the relevant permission — no conditionals needed at the call site.

```tsx
import { CreateButton, DeleteIconButton } from '@/components/permission-provider';

// Renders nothing when canCreate is false. Accepts all standard Button props.
<CreateButton size="sm" onClick={openNew}>
    <Plus className="mr-1.5 size-4" />
    New Record
</CreateButton>

// Renders a ghost trash icon button. Renders nothing when canDelete is false.
<DeleteIconButton onClick={() => handleDelete(item)} />
```

### Reading permissions directly

Use `usePermissionContext()` inside any descendant for non-button cases — cursor styles, conditional table columns, form open guards, etc.

```tsx
import { usePermissionContext } from '@/components/permission-provider';

function MyTab() {
    const { canCreate, canUpdate, canDelete } = usePermissionContext();

    return (
        <>
            {/* Conditional table column header */}
            {canDelete && <th className="w-10 px-4 py-2.5"></th>}

            {/* Clickable row only when edit is allowed */}
            <div
                className={canUpdate ? 'cursor-pointer hover:border-blue-400/60' : ''}
                onClick={() => canUpdate && openEdit(item)}
            >

            {/* Form panel — open only when create or update is allowed */}
            <SidePanelGenerator open={(canCreate || canUpdate) && panelOpen} ...>
        </>
    );
}
```

### Permission matrix

| Context | Source | `canCreate` | `canUpdate` | `canDelete` |
|---|---|---|---|---|
| Dev — Manager | `workspace_role = 'manager'` | Yes | Yes | Yes |
| Dev — Editor | `workspace_role = 'editor'` | Yes | Yes | No |
| Dev — Viewer | `workspace_role = 'viewer'` | No | No | No |
| Dev — Superadmin/Admin | `workspace_role` absent | Yes | Yes | Yes |
| Portal — Editor | `readOnly = false` | Yes | Yes | No |
| Portal — Viewer | `readOnly = true` | No | No | No |

Portal clients can never delete regardless of their portal role.

### `usePermissions` hook (lower level)

`usePermissions` is the underlying hook used by `PermissionProvider`. You generally do not call it directly in a page or component — use `PermissionProvider` + `usePermissionContext()` instead. It is documented in `resources/js/hooks/use-permissions.ts`.

### Reading `workspace_role` directly

If you need the raw role string for display purposes (e.g. showing a role badge):

```tsx
const { workspace_role } = usePage().props;
```

The `WorkspaceRole` type (`'manager' | 'editor' | 'viewer'`) is exported from `@/types`.

---

## Admin UI — Dev Team Tab

The superadmin manages workspace members from the **Dev Team** tab on the workspace detail page (`/admin/workspaces/{workspace}`).

- Assigned devs are listed with their current role and a role select (Manager / Editor / Viewer).
- Changing the select immediately calls `PUT admin/workspaces/{workspace}/users/{user}` with the new role.
- Pending invitations are shown inline; they cannot have a role set until they accept.
- Devs can be removed from the workspace using the Remove button.

### Routes for dev assignment (`WorkspaceUserController`)

All require `auth + verified + superadmin`.

| Method | URL | Name | Description |
|---|---|---|---|
| POST | `/admin/workspaces/{workspace}/users` | `admin.workspaces.users.store` | Assign a dev with a role |
| PUT | `/admin/workspaces/{workspace}/users/{user}` | `admin.workspaces.users.update` | Change a dev's workspace role |
| DELETE | `/admin/workspaces/{workspace}/users/{user}` | `admin.workspaces.users.destroy` | Remove a dev from the workspace |

**`store` payload:**

```json
{ "user_id": 5, "role": "editor" }
```

**`update` payload:**

```json
{ "role": "manager" }
```

---

## Adding Policies for New Models

1. Create the policy: `php artisan make:policy MyModelPolicy --model=MyModel`.
2. Add the `before()` hook:

```php
public function before(User $user, string $ability): ?bool
{
    if ($user->isAdmin()) {
        return true;
    }

    return null;
}
```

3. Implement each ability method using `$user->workspaceRole($workspace)->canCreate()` etc.
4. Ensure `Controller.php` still has `use AuthorizesRequests;` (it does).
5. Call `$this->authorize()` in the controller.

---

## Testing

```php
use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;

// Create a workspace member with a specific role
$workspace->users()->attach($user->id, ['role' => WorkspaceRole::Viewer->value]);

// Assert a Viewer cannot create a project
$this->actingAs($user)
    ->withSession([SelectWorkspaceController::SESSION_KEY => $workspace->id])
    ->post(route('project-management.projects.store'), [...])
    ->assertForbidden();

// Assert a Manager can delete a project
$workspace->users()->updateExistingPivot($user->id, ['role' => WorkspaceRole::Manager->value]);

$this->actingAs($user)
    ->withSession([SelectWorkspaceController::SESSION_KEY => $workspace->id])
    ->delete(route('project-management.projects.destroy', $project))
    ->assertRedirect();
```

See `tests/Feature/ProjectManagement/` for full coverage examples.
