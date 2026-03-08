# Client Portal

The client portal gives a workspace's client read or edit access to that workspace's tool data through a shareable, token-secured URL. Clients do not have user accounts — they authenticate via a single-use token link and maintain a session for their visit.

---

## Architecture Overview

```
workspace.portal_token (nullable string, 48 chars)
  ↓ generated/revoked by superadmin on the workspace show page
https://app.xnr.test/portal/enter/{token}  →  session stored  →  /portal/dashboard
  ↓ portal session active (portal_workspace_id in session)
https://app.xnr.test/portal/tools/*  →  RequirePortalAccess middleware  →  PortalToolController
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
2. Loads the workspace with its `client` and `workspaceTools` relations.
3. Aborts 403 if the workspace is not found (token was revoked after the session started).
4. Stores the workspace as a request attribute: `$request->attributes->get('portal_workspace')`.
5. Shares two Inertia props:
   - `portal_client_name` — client name (or workspace name if no client).
   - `portal_nav` — tool nav groups built from `Navigation::forPortal($workspace)`.

---

## Portal Routes

| Method | URL | Name | Description |
|---|---|---|---|
| GET | `https://app.xnr.test/portal/enter/{token}` | `portal.enter` | Token entry point (rate-limited, no session required) |
| GET | `https://app.xnr.test/portal/left` | `portal.left` | Post-logout confirmation page |
| GET | `https://app.xnr.test/portal/dashboard` | `portal.dashboard` | Portal home |
| DELETE | `https://app.xnr.test/portal/leave` | `portal.leave` | End the portal session |
| GET | `https://app.xnr.test/portal/tools/project-management` | `portal.tools.project-management` | Project Management tool view |
| GET | `https://app.xnr.test/portal/tools/meetings` | `portal.tools.meetings` | Meetings & Notes tool view |
| GET | `https://app.xnr.test/portal/tools/invoicing` | `portal.tools.invoicing` | Invoicing tool view |
| GET | `https://app.xnr.test/portal/tools/time-tracking` | `portal.tools.time-tracking` | Time Tracking tool view |
| GET | `https://app.xnr.test/portal/tools/file-management` | `portal.tools.file-management` | File Management tool view |
| GET | `https://app.xnr.test/portal/tools/expenses` | `portal.tools.expenses` | Expenses tool view |
| GET | `https://app.xnr.test/portal/tools/proposals` | `portal.tools.proposals` | Proposals tool view |
| GET | `https://app.xnr.test/portal/tools/communication` | `portal.tools.communication` | Communication tool view |

All tool routes require the `portal` middleware. The entry and left routes do not.

---

## Portal Roles

Each tool enabled for a workspace has an independent portal role that controls whether the client can edit data or only view it.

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

The role is stored in the `workspace_tools.portal_role` column and defaults to `viewer`.

### How `readOnly` reaches the frontend

`PortalToolController` reads the role from the tool record and passes it as a prop:

```php
$toolRecord = $workspace->workspaceTools()
    ->where('tool', Tool::ProjectManagement->value)
    ->first();

$readOnly = $toolRecord->portal_role->isReadOnly();

return Inertia::render('tools/project-management', [
    'readOnly' => $readOnly,
    // ...
]);
```

The page component wraps its output in `PermissionProvider` (passing `readOnly`), which makes permissions available to the entire component tree automatically. Use `CreateButton` and `DeleteIconButton` for permission-aware action buttons, and `usePermissionContext()` for non-button cases.

```tsx
import { CreateButton, DeleteIconButton, PermissionProvider, usePermissionContext } from '@/components/permission-provider';

export default function MyToolPage({ tabs, readOnly }: Props) {
    return (
        <PermissionProvider readOnly={readOnly}>
            <ToolLayout ...>{renderTab}</ToolLayout>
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

### Tool access guard

Every `PortalToolController` method also guards against accessing a tool that is not enabled for the workspace:

```php
abort_unless($workspace->hasTool(Tool::ProjectManagement), 403, 'Tool not available.');
```

This prevents a client from navigating directly to a tool URL after the superadmin disables it.

---

## Admin UI — Client Portal Tab

The **Client Portal** tab on the workspace detail page (`/admin/workspaces/{workspace}`) has two sections:

**Portal link** — shows the shareable entry URL when a token exists, with buttons to copy the link, regenerate it, or revoke access entirely.

**Tool access** — lists every enabled tool with a role select dropdown (Editor / Viewer). Changing the select immediately patches `workspace_tools.portal_role` for that tool via `PATCH /admin/workspaces/{workspace}/tools/{tool}`.

---

## Changing a Tool's Portal Role (Admin)

The portal role is updated through the same `WorkspaceToolController::update` route used for tab configuration:

```ts
router.patch(
    updateTool({ workspace: workspace.slug, tool: tool.key }).url,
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
| Role source | `workspace_user.role` pivot | `workspace_tools.portal_role` |
| Role scope | Whole workspace | Per tool |
| Max permissions | Manager (full CRUD including delete) | Editor (create + update, never delete) |
| Enforcement | Laravel Policies (`ProjectPolicy`, `TaskPolicy`) | `readOnly` prop from `PortalToolController` |
| Middleware | `RequireWorkspaceContext` (`workspace`) | `RequirePortalAccess` (`portal`) |

---

## Security Notes

- Portal tokens are 48 random characters — brute-force is not feasible.
- The entry route is rate-limited to 10 requests per minute per IP.
- Session `regenerate()` is called on entry to prevent session fixation.
- Revoking a token immediately prevents new sessions; in-flight sessions remain valid until they expire.
- The workspace must be `active` — inactive workspaces return 403 on entry.
- Each tool method verifies the tool is actually enabled for the workspace before rendering.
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

// Access a tool as a viewer (read only)
$workspace->workspaceTools()->where('tool', 'project_management')
    ->update(['portal_role' => PortalRole::Viewer->value]);

$this->withSession(['portal_workspace_id' => $workspace->id])
    ->get(route('portal.tools.project-management'))
    ->assertOk()
    ->assertInertia(fn ($page) => $page->where('readOnly', true));

// Blocked when workspace is inactive
$workspace->update(['status' => 'inactive']);

$this->get(route('portal.enter', 'test-token-48chars'))
    ->assertForbidden();
```

See `tests/Feature/Portal/` for full coverage.
