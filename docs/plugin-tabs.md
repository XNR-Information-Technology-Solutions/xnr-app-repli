# Plugin Tabs

Each plugin page has a set of tabs (Overview, Contacts, etc.). By default all tabs defined in `Plugin::availableTabs()` are shown. The superadmin can restrict which tabs are visible per workspace when enabling a plugin.

---

## How It Works

```
Plugin::availableTabs()               — source of truth for all possible tabs
workspace_plugins.tabs (JSON)         — per-workspace override (null = show all)
Workspace::pluginTabs(Plugin)         — returns override or falls back to all tabs
PluginController                      — loads configured tabs and sends to Inertia
Plugin page (resources/js/pages/plugins/) — receives tabs prop, renders TabGenerator
```

---

## Default Tabs per Plugin

| Plugin | Default Tabs |
|---|---|
| Project Management | Overview, Projects, Tasks, Timeline |
| CRM | Overview, Contacts, Leads, Deals, Activity |
| Invoicing & Billing | Overview, Invoices, Payments, Clients, Reports |
| Team Management | Overview, Members, Roles, Permissions, Activity |
| File Management | Overview, Files, Folders, Shared, Recent |
| Analytics | Overview, Reports, Charts, Exports |
| Proposals & Contracts | Overview, Proposals, Contracts, Templates |
| Knowledge Base | Overview, Articles, Categories, Drafts |

These are defined in `app/Enums/Plugin.php` via `availableTabs()`.

---

## Adding Tabs to a New Plugin

When you add a new plugin case, add the tabs to `availableTabs()` in `app/Enums/Plugin.php`:

```php
self::MyNewFeature => [
    ['key' => 'overview', 'label' => 'Overview'],
    ['key' => 'items',    'label' => 'Items'],
    ['key' => 'reports',  'label' => 'Reports'],
],
```

Rules:

- Always include `overview` as the first tab.
- Keys must be lowercase, no spaces (use hyphens for multi-word: `my-tab`).
- Labels are the display text shown in the tab nav.

---

## Changing the Tabs on a Plugin Page

Plugin pages live in `resources/js/pages/plugins/`. Each page receives `tabs` as an Inertia prop — do not hardcode tabs on the page. The prop is set by `PluginController` from the backend config.

```tsx
// resources/js/pages/plugins/crm.tsx
import type { TabDefinition } from '@/types';

export default function CrmPage({ tabs }: { tabs: TabDefinition[] }) {
    return (
        <TabGenerator tabs={tabs} defaultTab="overview">
            {(activeTab) => (
                <>
                    {activeTab === 'overview' && <CrmOverview />}
                    {activeTab === 'contacts' && <ContactsList />}
                </>
            )}
        </TabGenerator>
    );
}
```

If you add a new tab key in `availableTabs()`, add the corresponding `activeTab === 'new-key'` branch on the page.

---

## Superadmin Per-Workspace Tab Configuration

The superadmin can restrict which tabs are visible for a plugin on a per-workspace basis from the **Plugins** tab on the workspace detail page (`/admin/workspaces/{workspace}`).

### Flow

1. Superadmin enables a plugin for a workspace (creates a `workspace_plugins` row, `tabs` is `null` = all tabs shown).
2. Superadmin clicks **Configure tabs** on the plugin card.
3. A side panel opens with checkboxes for every available tab.
4. Saving sends `PATCH /admin/workspaces/{workspace}/plugins/{plugin}` with `{ tabs: ['overview', 'contacts'] }`.
5. The backend validates the keys, rebuilds the tab objects with labels, and saves them as JSON.
6. When a dev opens the CRM page, `PluginController` reads the configured tabs for their workspace and passes them as the `tabs` prop.

### API Endpoint

```
PATCH /admin/workspaces/{workspace}/plugins/{plugin}
```

Request body:

```json
{ "tabs": ["overview", "contacts", "deals"] }
```

Rules enforced by the backend:
- Must include at least one tab.
- All tab keys must be valid keys from `Plugin::availableTabs()` for that plugin.

### Backend — `WorkspacePlugin` Model

```php
// The tabs column is cast to array automatically
$workspacePlugin->tabs; // array|null

// null means "all tabs" (no restriction)
// ['overview', 'contacts'] means only those two tabs are shown
```

### Backend — `Workspace::pluginTabs()`

```php
// Returns the configured tabs for a plugin, or all available if not configured
$workspace->pluginTabs(Plugin::Crm);
// Returns: [['key' => 'overview', 'label' => 'Overview'], ...]
```

### Backend — `PluginController`

```php
// In each plugin controller method, tabs come from the workspace config
private function tabs(Request $request, Plugin $plugin): array
{
    $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);
    $workspace = Workspace::find($workspaceId);

    return $workspace
        ? $workspace->pluginTabs($plugin)
        : $plugin->availableTabs();
}
```

---

## Adding Tabs to `availableTabs()` for an Existing Plugin

1. Add the new entry to `availableTabs()` in `app/Enums/Plugin.php`:

```php
self::Crm => [
    // ... existing tabs ...
    ['key' => 'tasks', 'label' => 'Tasks'], // new
],
```

2. Add a new `activeTab === 'tasks'` branch on the plugin page.

3. Existing workspace configs that do not include the new `tasks` key will not show it (they keep their saved list). Workspaces with `tabs = null` (all tabs) will show the new tab automatically.

---

## Removing a Tab

1. Remove it from `availableTabs()`.
2. Remove the branch from the plugin page.
3. Optionally run a migration or tinker command to clean up saved workspace configs that reference the removed key (the UI will not break — the key is simply not rendered).

---

## Types

```ts
// resources/js/types/plugin.ts
export type PluginTab = { key: string; label: string };

export type PluginItem = {
    key: PluginKey;
    label: string;
    description: string;
    icon: string;
    enabled: boolean;
    available_tabs: PluginTab[];  // all possible tabs for this plugin
    tabs: PluginTab[];             // currently configured tabs (or all if not restricted)
};
```

```ts
// resources/js/types/index.ts
export type TabDefinition = {
    key: string;
    label: string;
    badge?: number;
};
```
