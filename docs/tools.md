# Tool System

Tools are feature modules (Project Management, Meetings, Invoicing, etc.) enabled per workspace by the superadmin. Every dev assigned to a workspace inherits the same set of tools that workspace has enabled — there are no per-user tool overrides.

---

## Available Tools

| Key | Label |
|---|---|
| `project_management` | Project Management |
| `meetings` | Meetings & Notes |
| `invoicing` | Invoicing & Billing |
| `time_tracking` | Time Tracking |
| `file_management` | File Management |
| `expenses` | Expenses |
| `proposals` | Proposals & Contracts |
| `communication` | Communication |

These are defined as enum cases in [app/Enums/Tool.php](../app/Enums/Tool.php).

---

## Architecture

```
App\Enums\Tool         — source of truth, 8 cases with label/description/icon
workspace_tools table  — workspace_id + tool (enum value), unique pair
App\Models\WorkspaceTool — model, tool column cast to Tool enum
App\Models\Workspace     — enabledTools / hasTool / enableTool / disableTool
```

---

## Workspace Model Helpers

```php
// Check if a workspace has a tool enabled
$workspace->hasTool(Tool::TimeTracking); // bool

// Enable a tool (skips if already enabled)
$workspace->enableTool(Tool::TimeTracking);

// Disable a tool
$workspace->disableTool(Tool::TimeTracking);

// Get all enabled tools as a Collection<Tool>
$workspace->enabledTools();
```

---

## Roles

| Role | Value | Can access admin panel |
|---|---|---|
| Superadmin | `superadmin` | Yes — manages all workspaces, tools, and invitations |
| User | `user` | No — sees only their selected workspace's tools |

```php
$user->isSuperadmin(); // bool
```

---

## Admin UI

The superadmin manages tools per workspace via the **Tools** tab on the workspace detail page (`/admin/workspaces/{workspace}`).

**Admin routes** (all require `auth + verified + superadmin` middleware):

| Method | URL | Name | Description |
|---|---|----|---|
| GET | `/admin/users` | `admin.users.index` | List all non-superadmin users |
| GET | `/admin/users/{user}` | `admin.users.show` | User detail page |
| GET | `/admin/workspaces` | `admin.workspaces.index` | List all workspaces |
| GET | `/admin/workspaces/{workspace}` | `admin.workspaces.show` | Workspace detail (Details / Relations / Tools tabs) |
| POST | `/admin/workspaces` | `admin.workspaces.store` | Create a workspace |
| PATCH | `/admin/workspaces/{workspace}` | `admin.workspaces.update` | Update a workspace |
| DELETE | `/admin/workspaces/{workspace}` | `admin.workspaces.destroy` | Delete a workspace |
| POST | `/admin/workspaces/{workspace}/users` | `admin.workspaces.users.store` | Assign a dev to a workspace directly |
| DELETE | `/admin/workspaces/{workspace}/users/{user}` | `admin.workspaces.users.destroy` | Remove a dev from a workspace |
| POST | `/admin/workspaces/{workspace}/invitations` | `admin.workspaces.invitations.store` | Invite a dev to a workspace |
| DELETE | `/admin/workspaces/{workspace}/invitations/{invitation}` | `admin.workspaces.invitations.destroy` | Cancel a pending invitation |
| POST | `/admin/workspaces/{workspace}/tools` | `admin.workspaces.tools.store` | Enable a tool for a workspace |
| PATCH | `/admin/workspaces/{workspace}/tools/{tool}` | `admin.workspaces.tools.update` | Configure which tabs are visible |
| DELETE | `/admin/workspaces/{workspace}/tools/{tool}` | `admin.workspaces.tools.destroy` | Disable a tool |
| GET | `/admin/clients` | `admin.clients.index` | List all clients |
| POST | `/admin/clients` | `admin.clients.store` | Create a client (also creates its workspace) |
| GET | `/admin/clients/{client}` | `admin.clients.show` | Client detail page |
| PATCH | `/admin/clients/{client}` | `admin.clients.update` | Update a client |
| DELETE | `/admin/clients/{client}` | `admin.clients.destroy` | Delete a client |

**Middleware:** `RequireSuperadmin` — aborts with `403` for anyone who isn't `superadmin`.

---

## Adding a New Tool

1. Add a new case to `App\Enums\Tool`:

```php
case MyNewFeature = 'my_new_feature';
```

2. Add `label()`, `description()`, and `icon()` entries to each match block in the enum.
3. Add an `availableTabs()` entry listing all tabs for the new tool.
4. Create the tool page in `resources/js/pages/tools/` following the existing pattern.
5. Register the route in `routes/web.php` under the tools group.

No seeder or migration is needed — tools are enum values stored directly in the `workspace_tools.tool` column.

See [Tool Tabs](./tool-tabs.md) for how tool tabs are defined and configured.

See [Project Management Tool](./project-management.md) for a full reference on the built-out Project Management tool (models, enums, routes, Gantt chart).

See [File Management Tool](./file-management.md) for a full reference on the built-out File Management tool (models, disk storage, routes, upload/edit forms, sharing).

---

## Sidebar Nav

The sidebar navigation for dev users is built from the current workspace's enabled tools using `App\Navigation`:

```php
$groups = Navigation::forWorkspace($workspace);
// Returns an array of NavGroup objects, each with label and items
```

The result is shared as a lazy Inertia prop (`nav`) in `HandleInertiaRequests`. The `app-sidebar.tsx` component receives it and renders one `NavMain` per group.

Superadmin users receive a hardcoded admin nav (Users + Workspaces) rendered directly in the sidebar — `Navigation::forWorkspace()` is not called for them.

See [Sidebar Navigation](./sidebar-navigation.md) for a full reference on how nav groups and items are built.

See [Workspace Context](./workspace-context.md) for how the selected workspace is surfaced in the sidebar and how devs are onboarded through invitations.

---

## Tool Tabs

Each tool page uses a tab nav built from `Tool::availableTabs()`. The superadmin can restrict which tabs are shown per workspace.

See [Tool Tabs](./tool-tabs.md) for the full reference.
