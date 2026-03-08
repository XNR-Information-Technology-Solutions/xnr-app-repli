# Client Portal

The client portal gives a workspace's client read or edit access to that workspace's plugin data through a shareable, token-secured URL. Clients do not have user accounts — they authenticate via a single-use token link and maintain a session for their visit.

---

## Architecture Overview

```
workspace.portal_token (nullable string, 48 chars)
  ↓ generated/revoked by superadmin on the workspace show page
/portal/enter/{token}  →  session stored  →  /portal/dashboard
  ↓ portal session active (portal_workspace_id in session)
/portal/plugins/*  →  RequirePortalAccess middleware  →  PortalPluginController
```

---

## Token Management

Portal access is controlled by a `portal_token` column on the `workspaces` table. When no token exists the portal is disabled for that workspace.

| Action | Controller | What happens |
|---|---|---|
| Generate | `WorkspacePortalController::generate` | Writes a new 48-char random token to `portal_token`. If a token already exists, it is replaced (old links stop working). |
| Revoke | `WorkspacePortalController::revoke` | Nullifies `portal_token`. All existing sessions keep working until they expire, but no new entry is possible. |

The superadmin manages this from the **Client Portal** tab on the workspace detail page (`/admin/workspaces/{workspace}`).

### Admin routes (require `auth + verified + superadmin`)

| Method | URL | Name | Description |
|---|---|---|---|
| POST | `/admin/workspaces/{workspace}/portal` | `admin.workspaces.portal.generate` | Generate or regenerate the token |
| DELETE | `/admin/workspaces/{workspace}/portal` | `admin.workspaces.portal.revoke` | Revoke the token |

---

## Entry Flow

```
Client receives the portal URL: /portal/enter/{token}
  → PortalController::enter()
      → looks up workspace by portal_token (404 if not found)
      → aborts 403 if workspace is not active
      → stores portal_workspace_id in session
      → regenerates session (prevents session fixation)
      → redirects to /portal/dashboard
```

The entry route is rate-limited to **10 requests per minute** per IP (`throttle:10,1`).

---

## Session & Middleware

The `portal` middleware alias maps to `RequirePortalAccess`. It is applied to all `/portal/*` routes except the entry point.

On each request it:

1. Reads `portal_workspace_id` from the session.
2. Loads the workspace with its `client` and `workspacePlugins` relations.
3. Aborts 403 if the workspace is not found (token was revoked after the session started).
4. Stores the workspace as a request attribute: `$request->attributes->get('portal_workspace')`.
5. Shares two Inertia props:
   - `portal_client_name` — client name (or workspace name if no client).
   - `portal_nav` — plugin nav groups built from `Navigation::forPortal($workspace)`.

---

## Portal Routes

| Method | URL | Name | Description |
|---|---|---|---|
| GET | `/portal/enter/{token}` | `portal.enter` | Token entry point (rate-limited, no session required) |
| GET | `/portal/left` | `portal.left` | Post-logout confirmation page |
| GET | `/portal/dashboard` | `portal.dashboard` | Portal home |
| DELETE | `/portal/leave` | `portal.leave` | End the portal session |
| GET | `/portal/plugins/project-management` | `portal.plugins.project-management` | Project Management plugin view |
| GET | `/portal/plugins/crm` | `portal.plugins.crm` | CRM plugin view |
| GET | `/portal/plugins/invoicing` | `portal.plugins.invoicing` | Invoicing plugin view |
| GET | `/portal/plugins/team-management` | `portal.plugins.team-management` | Team Management plugin view |
| GET | `/portal/plugins/file-management` | `portal.plugins.file-management` | File Management plugin view |
| GET | `/portal/plugins/analytics` | `portal.plugins.analytics` | Analytics plugin view |
| GET | `/portal/plugins/proposals` | `portal.plugins.proposals` | Proposals plugin view |
| GET | `/portal/plugins/knowledge-base` | `portal.plugins.knowledge-base` | Knowledge Base plugin view |

All plugin routes require the `portal` middleware. The entry and left routes do not.

---

## Portal Roles

Each plugin enabled for a workspace has an independent portal role that controls whether the client can edit data or only view it.

### `PortalRole` enum

```php
App\Enums\PortalRole
```

| Case | Value | Read only |
|---|---|---|
| `Editor` | `editor` | No — client can create and update records |
| `Viewer` | `viewer` | Yes — client sees data but cannot change it |

```php
$role->isReadOnly(); // bool
```

The role is stored in the `workspace_plugins.portal_role` column and defaults to `viewer`.

### How `readOnly` reaches the frontend

`PortalPluginController` reads the role from the plugin record and passes it as a prop:

```php
$pluginRecord = $workspace->workspacePlugins()
    ->where('plugin', Plugin::ProjectManagement->value)
    ->first();

$readOnly = $pluginRecord->portal_role->isReadOnly();

return Inertia::render('plugins/project-management', [
    'readOnly' => $readOnly,
    // ...
]);
```

The page component wraps its output in `PermissionProvider` (passing `readOnly`), which makes permissions available to the entire component tree automatically. Use `CreateButton` and `DeleteIconButton` for permission-aware action buttons, and `usePermissionContext()` for non-button cases.

```tsx
import { CreateButton, DeleteIconButton, PermissionProvider, usePermissionContext } from '@/components/permission-provider';

export default function MyPluginPage({ tabs, readOnly }: Props) {
    return (
        <PermissionProvider readOnly={readOnly}>
            <PluginLayout ...>{renderTab}</PluginLayout>
        </PermissionProvider>
    );
}

function MyTab() {
    const { canCreate, canDelete } = usePermissionContext();

    return (
        <>
            <CreateButton size="sm" onClick={openNew}>New Record</CreateButton>
            {canDelete && (
                <td>
                    <DeleteIconButton onClick={() => handleDelete(item)} />
                </td>
            )}
        </>
    );
}
```

See [Permissions — `usePermissions` Hook and `PermissionProvider`](./permissions.md#usepermissions-hook-and-permissionprovider) for the full API reference and permission matrix.

### Plugin access guard

Every `PortalPluginController` method also guards against accessing a plugin that is not enabled for the workspace:

```php
abort_unless($workspace->hasPlugin(Plugin::ProjectManagement), 403, 'Plugin not available.');
```

This prevents a client from navigating directly to a plugin URL after the superadmin disables it.

---

## Admin UI — Client Portal Tab

The **Client Portal** tab on the workspace detail page (`/admin/workspaces/{workspace}`) has two sections:

**Portal link** — shows the shareable entry URL when a token exists, with buttons to copy the link, regenerate it, or revoke access entirely.

**Plugin access** — lists every enabled plugin with a role select dropdown (Editor / Viewer). Changing the select immediately patches `workspace_plugins.portal_role` for that plugin via `PATCH /admin/workspaces/{workspace}/plugins/{plugin}`.

---

## Changing a Plugin's Portal Role (Admin)

The portal role is updated through the same `WorkspacePluginController::update` route used for tab configuration:

```ts
router.patch(
    updatePlugin({ workspace: workspace.slug, plugin: plugin.key }).url,
    { portal_role: 'editor' },
    { preserveScroll: true }
);
```

---

## Portal vs Dev Team Access

| | Dev Team | Client Portal |
|---|---|---|
| Who | Logged-in users with an account | Clients with a token link — no account |
| Auth | Laravel session + workspace selection | Token → portal session |
| Role source | `workspace_user.role` pivot | `workspace_plugins.portal_role` |
| Role scope | Whole workspace | Per plugin |
| Max permissions | Manager (full CRUD including delete) | Editor (create + update, never delete) |
| Enforcement | Laravel Policies (`ProjectPolicy`, `TaskPolicy`) | `readOnly` prop from `PortalPluginController` |
| Middleware | `RequireWorkspaceContext` (`workspace`) | `RequirePortalAccess` (`portal`) |

---

## Security Notes

- Portal tokens are 48 random characters — brute-force is not feasible.
- The entry route is rate-limited to 10 requests per minute per IP.
- Session `regenerate()` is called on entry to prevent session fixation.
- Revoking a token immediately prevents new sessions; in-flight sessions remain valid until they expire.
- The workspace must be `active` — inactive workspaces return 403 on entry.
- Each plugin method verifies the plugin is actually enabled for the workspace before rendering.
- Member email addresses and other internal user data are never shared in portal API responses.

---

## Testing

```php
use App\Enums\PortalRole;
use App\Models\Workspace;

// Enter the portal
$workspace = Workspace::factory()->create(['portal_token' => 'test-token-48chars']);

$this->get(route('portal.enter', 'test-token-48chars'))
    ->assertRedirect(route('portal.dashboard'));

// Access a plugin as a viewer (read only)
$workspace->workspacePlugins()->where('plugin', 'project_management')
    ->update(['portal_role' => PortalRole::Viewer->value]);

$this->withSession(['portal_workspace_id' => $workspace->id])
    ->get(route('portal.plugins.project-management'))
    ->assertOk()
    ->assertInertia(fn ($page) => $page->where('readOnly', true));

// Blocked when workspace is inactive
$workspace->update(['status' => 'inactive']);

$this->get(route('portal.enter', 'test-token-48chars'))
    ->assertForbidden();
```

See `tests/Feature/Portal/` for full coverage.
