# Workspace Context

Before a dev user can access any part of the application, they must be invited to a workspace by the superadmin and accept that invitation. Once accepted they are formally assigned to the workspace and can select it as their active workspace.

Superadmin users bypass this requirement entirely.

---

## Dev Onboarding Flow

```
Superadmin invites dev (Relations tab on workspace page)
  → Dev receives a pending invitation
  → Dev visits /invitations → accepts
  → Dev is added to workspace_user (becomes a member)
  → Dev can now select the workspace at /select-workspace
```

Once a workspace is selected:

```
/select-workspace (picker) → /dashboard → sidebar with workspace plugin nav
```

If the session already has a valid workspace selected, the picker is skipped.

---

## Invitation System

### Architecture

```
App\Enums\InvitationStatus   — Pending | Accepted | Declined
workspace_invitations table    — workspace_id, user_id, invited_by, status, accepted_at
App\Models\WorkspaceInvitation — casts status to InvitationStatus, casts accepted_at to datetime
App\Models\Workspace           — invitations(): HasMany
```

### Invitation Lifecycle

1. **Superadmin invites dev** — opens the Relations tab on a workspace page, types a name or email in the search panel, clicks Invite. A `WorkspaceInvitation` is created with `status = pending`. A dev can only have one pending invitation per workspace at a time.

2. **Dev accepts or declines** — dev visits `/invitations`, sees all pending invitations with workspace details and how long ago they were sent. Accepting sets `status = accepted`, records `accepted_at`, and inserts a row into `workspace_user`. Declining sets `status = declined` and does not add the user to the workspace.

3. **Superadmin cancels** — clicking Cancel invite on the Relations tab deletes the pending invitation (only pending invitations can be cancelled).

### Invitation Routes

| Method | URL | Name | Description |
|---|---|---|---|
| GET | `/invitations` | `invitations.index` | Dev's pending invitations page |
| PATCH | `/invitations/{invitation}/accept` | `invitations.accept` | Accept an invitation |
| PATCH | `/invitations/{invitation}/decline` | `invitations.decline` | Decline an invitation |
| POST | `/admin/workspaces/{workspace}/invitations` | `admin.workspaces.invitations.store` | Superadmin invites a dev |
| DELETE | `/admin/workspaces/{workspace}/invitations/{invitation}` | `admin.workspaces.invitations.destroy` | Cancel a pending invitation |

Dev routes require `auth + verified`. Admin routes require `auth + verified + superadmin`.

### `InvitationController` (dev-facing)

- `index()` — returns all pending invitations for the authenticated user, each with `{ id, workspace: { id, name, status }, invited_at }`.
- `accept($invitation)` — aborts 403 if the invitation does not belong to the user or is not pending. Sets status to `Accepted`, records `accepted_at`, attaches user to workspace via `syncWithoutDetaching`.
- `decline($invitation)` — same ownership/status check. Sets status to `Declined`.

### `WorkspaceInvitationController` (superadmin-facing)

- `store($workspace, $request)` — validates `user_id`, aborts if the target is a superadmin or already a workspace member, creates or returns an existing pending invitation via `firstOrCreate`.
- `destroy($workspace, $invitation)` — aborts if invitation belongs to a different workspace or is not pending. Deletes the record.

### Sidebar Badge

`HandleInertiaRequests` shares a lazy `pendingInvitationsCount` prop on every page. For dev users it counts their pending invitations; for superadmins it returns `0`.

`app-sidebar.tsx` reads `pendingInvitationsCount` and renders an **Account** nav group with an Invitations link. When the count is above zero a badge pill appears on the nav item.

```tsx
import type { SharedData } from '@/types';

const { pendingInvitationsCount } = usePage<SharedData>().props;
```

---

## Workspace Selection Flow

```
RequireCompanyContext (middleware)
  → checks session for 'current_workspace_id'
  → verifies user is still assigned to that workspace
  → redirects to select-workspace.index if missing or invalid

SelectWorkspaceController
  → index()   — shows the picker (auto-selects when only 1 workspace assigned)
  → store()   — validates workspace_id, stores in session
  → destroy() — clears session, redirects back to picker (switch workspace)

HandleInertiaRequests
  → shares currentWorkspace as a lazy Inertia prop
  → { id, name } or null (null for superadmin or no selection)

app-sidebar.tsx
  → reads currentWorkspace from usePage() props
  → shows workspace context button above nav groups for dev users
  → clicking the button calls destroy() to switch workspace
```

---

## Middleware

`RequireWorkspaceContext` is registered under the alias `workspace` in `bootstrap/app.php`.

Apply it to any route that requires a selected workspace:

```php
Route::get('dashboard')->middleware(['auth', 'verified', 'workspace']);

// Or a group:
Route::middleware(['auth', 'verified', 'workspace'])->group(function () {
    // ...
});
```

The middleware:

1. Skips users whose role is `superadmin`.
2. Reads `current_workspace_id` from the session.
3. Verifies the stored workspace ID is still accessible to the user via the `workspaces()` relationship.
4. If missing or invalid, clears the session key and redirects to `select-workspace.index`.

---

## Routes

| Method | URL | Name | Description |
|---|---|---|---|
| GET | `/select-workspace` | `select-workspace.index` | Picker page |
| POST | `/select-workspace` | `select-workspace.store` | Store selected workspace in session |
| DELETE | `/select-workspace` | `select-workspace.destroy` | Clear selection (switch workspace) |

All three routes require `auth + verified` but do **not** have the `workspace` middleware.

---

## `SelectWorkspaceController`

```php
// Session key constant — use this instead of a magic string anywhere else
SelectWorkspaceController::SESSION_KEY // 'current_workspace_id'
```

**`index()`** — if the user has exactly one assigned workspace, it is auto-selected and the user is redirected to the dashboard without seeing the picker.

**`store(Workspace $workspace)`** — validates the `workspace_id` field, confirms the user is assigned to that workspace via `$user->workspaces()->findOrFail()`, then stores the ID in the session.

**`destroy()`** — forgets the session key and redirects to the picker. Used by the "Switch workspace" button in the sidebar.

---

## `currentWorkspace` Inertia Prop

`HandleInertiaRequests` shares a lazy `currentWorkspace` prop on every page:

```ts
type CurrentWorkspace = {
    id: number;
    name: string;
};
```

It is `null` when:
- The user is a superadmin.
- No workspace is selected in the session.
- The session workspace no longer exists or the user no longer has access.

Reading it in a page or component:

```tsx
import type { SharedData } from '@/types';

const { currentWorkspace } = usePage<SharedData>().props;
```

---

## Sidebar Workspace Banner

When `currentWorkspace` is not null, `app-sidebar.tsx` renders a workspace context button at the top of the sidebar content area (below the logo, above the plugin nav groups):

- Shows the workspace name and a "Switch workspace" label.
- Hovering reveals an `ArrowLeftRight` icon.
- Clicking calls `router.delete(switchWorkspace().url)` — imported as:

```ts
import { destroy as switchWorkspace } from '@/actions/App/Http/Controllers/SelectWorkspaceController';
```

---

## Workspaces

Companies are managed by the superadmin at `/admin/clients`. Creating a client automatically creates its associated workspace. The workspace detail page (`/admin/workspaces/{workspace}`) has three tabs:

- **Details** — workspace name and status.
- **Relations** — assigned and pending-invite devs. An "Invite Dev" button opens a side panel with a live name/email search.
- **Plugins** — toggle which plugins are enabled for the workspace.

Each **workspace** has:

| Column | Type | Notes |
|---|---|---|
| `id` | bigint | Primary key |
| `client_id` | bigint | FK to `clients` table |
| `name` | string | Required |
| `slug` | string | Auto-derived from name, unique |
| `status` | enum | `active`, `inactive` |
| `created_at` | timestamp | |
| `updated_at` | timestamp | |

Client contact details (email, phone, website, address, industry, notes) live on the `Client` model and are managed at `/admin/clients`.

Users are connected to workspaces through the `workspace_user` pivot table once an invitation has been accepted. The `User` model has a `workspaces()` BelongsToMany relationship and the `Workspace` model has a `users()` BelongsToMany relationship.

---

## Testing

```php
use App\Http\Controllers\SelectWorkspaceController;
use App\Enums\InvitationStatus;
use App\Models\WorkspaceInvitation;

// Inject a workspace into session for a test
$this->actingAs($user)
    ->withSession([SelectWorkspaceController::SESSION_KEY => $workspace->id])
    ->get(route('dashboard'))
    ->assertOk();

// Test the redirect when no workspace is selected
$this->actingAs($user)
    ->get(route('dashboard'))
    ->assertRedirect(route('select-workspace.index'));

// Test accepting an invitation
$invitation = WorkspaceInvitation::factory()->create([
    'user_id' => $user->id,
    'status'  => InvitationStatus::Pending,
]);

$this->actingAs($user)
    ->patch(route('invitations.accept', $invitation))
    ->assertRedirect();

expect($invitation->fresh()->status)->toBe(InvitationStatus::Accepted);
expect($user->workspaces)->toHaveCount(1);
```

See `tests/Feature/WorkspaceContextTest.php` and `tests/Feature/InvitationTest.php` for full test coverage.

