# Plugin System

Plugins are feature modules (Project Management, CRM, Invoicing, etc.) enabled per workspace by the superadmin. Every dev assigned to a workspace inherits the same set of plugins that workspace has enabled — there are no per-user plugin overrides.

---

## Available Plugins

| Key | Label |
|---|---|
| `project_management` | Project Management |
| `crm` | Client / CRM |
| `invoicing` | Invoicing & Billing |
| `team_management` | Team Management |
| `file_management` | File Management |
| `analytics` | Reporting & Analytics |
| `proposals` | Proposals & Contracts |
| `knowledge_base` | Knowledge Base |

These are defined as enum cases in [app/Enums/Plugin.php](../app/Enums/Plugin.php).

---

## Architecture

```
App\Enums\Plugin       — source of truth, all 8 cases with label/description/icon
workspace_plugins table  — workspace_id + plugin (enum value), unique pair
App\Models\WorkspacePlugin — model, plugin column cast to Plugin enum
App\Models\Workspace     — enabledPlugins / hasPlugin / enablePlugin / disablePlugin
```

---

## Workspace Model Helpers

```php
// Check if a workspace has a plugin enabled
$workspace->hasPlugin(Plugin::TeamManagement); // bool

// Enable a plugin (skips if already enabled)
$workspace->enablePlugin(Plugin::TeamManagement);

// Disable a plugin
$workspace->disablePlugin(Plugin::TeamManagement);

// Get all enabled plugins as a Collection<Plugin>
$workspace->enabledPlugins();
```

---

## Roles

| Role | Value | Can access admin panel |
|---|---|---|
| Superadmin | `superadmin` | Yes — manages all workspaces, plugins, and invitations |
| User | `user` | No — sees only their selected workspace's plugins |

```php
$user->isSuperadmin(); // bool
```

---

## Admin UI

The superadmin manages plugins per workspace via the **Plugins** tab on the workspace detail page (`/admin/workspaces/{workspace}`).

**Admin routes** (all require `auth + verified + superadmin` middleware):

| Method | URL | Name | Description |
|---|---|----|---|
| GET | `/admin/users` | `admin.users.index` | List all non-superadmin users |
| GET | `/admin/users/{user}` | `admin.users.show` | User detail page |
| GET | `/admin/workspaces` | `admin.workspaces.index` | List all workspaces |
| GET | `/admin/workspaces/{workspace}` | `admin.workspaces.show` | Workspace detail (Details / Relations / Plugins tabs) |
| POST | `/admin/workspaces` | `admin.workspaces.store` | Create a workspace |
| PATCH | `/admin/workspaces/{workspace}` | `admin.workspaces.update` | Update a workspace |
| DELETE | `/admin/workspaces/{workspace}` | `admin.workspaces.destroy` | Delete a workspace |
| POST | `/admin/workspaces/{workspace}/users` | `admin.workspaces.users.store` | Assign a dev to a workspace directly |
| DELETE | `/admin/workspaces/{workspace}/users/{user}` | `admin.workspaces.users.destroy` | Remove a dev from a workspace |
| POST | `/admin/workspaces/{workspace}/invitations` | `admin.workspaces.invitations.store` | Invite a dev to a workspace |
| DELETE | `/admin/workspaces/{workspace}/invitations/{invitation}` | `admin.workspaces.invitations.destroy` | Cancel a pending invitation |
| POST | `/admin/workspaces/{workspace}/plugins` | `admin.workspaces.plugins.store` | Enable a plugin for a workspace |
| PATCH | `/admin/workspaces/{workspace}/plugins/{plugin}` | `admin.workspaces.plugins.update` | Configure which tabs are visible |
| DELETE | `/admin/workspaces/{workspace}/plugins/{plugin}` | `admin.workspaces.plugins.destroy` | Disable a plugin |
| GET | `/admin/clients` | `admin.clients.index` | List all clients |
| POST | `/admin/clients` | `admin.clients.store` | Create a client (also creates its workspace) |
| GET | `/admin/clients/{client}` | `admin.clients.show` | Client detail page |
| PATCH | `/admin/clients/{client}` | `admin.clients.update` | Update a client |
| DELETE | `/admin/clients/{client}` | `admin.clients.destroy` | Delete a client |

**Middleware:** `RequireSuperadmin` — aborts with `403` for anyone who isn't `superadmin`.

---

## Adding a New Plugin

1. Add a new case to `App\Enums\Plugin`:

```php
case MyNewFeature = 'my_new_feature';
```

2. Add `label()`, `description()`, and `icon()` entries to each match block in the enum.
3. Add an `availableTabs()` entry listing all tabs for the new plugin.
4. Create the plugin page in `resources/js/pages/plugins/` following the existing pattern.
5. Register the route in `routes/web.php` under the plugins group.

No seeder or migration is needed — plugins are enum values stored directly in the `workspace_plugins.plugin` column.

See [Plugin Tabs](./plugin-tabs.md) for how plugin tabs are defined and configured.

See [Project Management Plugin](./project-management.md) for a full reference on the built-out Project Management plugin (models, enums, routes, Gantt chart).

---

## Sidebar Nav

The sidebar navigation for dev users is built from the current workspace's enabled plugins using `App\Navigation`:

```php
$groups = Navigation::forWorkspace($workspace);
// Returns an array of NavGroup objects, each with label and items
```

The result is shared as a lazy Inertia prop (`nav`) in `HandleInertiaRequests`. The `app-sidebar.tsx` component receives it and renders one `NavMain` per group.

Superadmin users receive a hardcoded admin nav (Users + Workspaces) rendered directly in the sidebar — `Navigation::forWorkspace()` is not called for them.

See [Sidebar Navigation](./sidebar-navigation.md) for a full reference on how nav groups and items are built.

See [Workspace Context](./workspace-context.md) for how the selected workspace is surfaced in the sidebar and how devs are onboarded through invitations.

---

## Plugin Tabs

Each plugin page uses a tab nav built from `Plugin::availableTabs()`. The superadmin can restrict which tabs are shown per workspace.

See [Plugin Tabs](./plugin-tabs.md) for the full reference.
