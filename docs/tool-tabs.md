# Tool Tabs

Each tool page has a set of tabs (Overview, Contacts, etc.). By default all tabs defined in `Tool::availableTabs()` are shown. The superadmin can restrict which tabs are visible per workspace when enabling a tool.

---

## How It Works

```
Tool::availableTabs()               — source of truth for all possible tabs
workspace_tools.tabs (JSON)         — per-workspace override (null = show all)
Workspace::toolTabs(Tool)           — returns override or falls back to all tabs
ToolController                      — loads configured tabs and sends to Inertia
Tool page (resources/js/pages/tools/) — receives tabs prop, renders TabGenerator
```

---

## Default Tabs per Tool

| Tool | Default Tabs |
|---|---|
| Project Management | Overview, Projects, Tasks, Timeline |
| Meetings & Notes | Overview, Meetings, Notes, Action Items |
| Invoicing & Billing | Overview, Invoices, Payments, Clients, Reports |
| Time Tracking | Overview, Time Entries, Timesheets, Reports, Billing |
| File Management | Overview, Files, Folders, Shared, Recent |
| Expenses | Overview, Expenses, Categories, Reports |
| Proposals & Contracts | Overview, Proposals, Contracts, Templates |
| Communication | Overview, Messages, Announcements, Activity |

These are defined in `app/Enums/Tool.php` via `availableTabs()`.

---

## Adding Tabs to a New Tool

When you add a new tool case, add the tabs to `availableTabs()` in `app/Enums/Tool.php`:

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

## Changing the Tabs on a Tool Page

Tool pages live in `resources/js/pages/tools/`. Each page receives `tabs` as an Inertia prop — do not hardcode tabs on the page. The prop is set by `ToolController` from the backend config.

```tsx
// resources/js/pages/tools/meetings.tsx
import type { TabDefinition } from '@/types';

export default function MeetingsPage({ tabs }: { tabs: TabDefinition[] }) {
    return (
        <TabGenerator tabs={tabs} defaultTab="overview">
            {(activeTab) => (
                <>
                    {activeTab === 'overview' && <MeetingsOverview />}
                    {activeTab === 'meetings' && <MeetingsList />}
                </>
            )}
        </TabGenerator>
    );
}
```

If you add a new tab key in `availableTabs()`, add the corresponding `activeTab === 'new-key'` branch on the page.

---

## Superadmin Per-Workspace Tab Configuration

The superadmin can restrict which tabs are visible for a tool on a per-workspace basis from the **Tools** tab on the workspace detail page (`/admin/workspaces/{workspace}`).

### Flow

1. Superadmin enables a tool for a workspace (creates a `workspace_tools` row, `tabs` is `null` = all tabs shown).
2. Superadmin clicks **Configure tabs** on the tool card.
3. A side panel opens with checkboxes for every available tab.
4. Saving sends `PATCH /admin/workspaces/{workspace}/tools/{tool}` with `{ tabs: ['overview', 'contacts'] }`.
5. The backend validates the keys, rebuilds the tab objects with labels, and saves them as JSON.
6. When a dev opens a tool page, `ToolController` reads the configured tabs for their workspace and passes them as the `tabs` prop.

### API Endpoint

```
PATCH /admin/workspaces/{workspace}/tools/{tool}
```

Request body:

```json
{ "tabs": ["overview", "contacts", "deals"] }
```

Rules enforced by the backend:
- Must include at least one tab.
- All tab keys must be valid keys from `Tool::availableTabs()` for that tool.

### Backend — `WorkspaceTool` Model

```php
// The tabs column is cast to array automatically
$workspaceTool->tabs; // array|null

// null means "all tabs" (no restriction)
// ['overview', 'contacts'] means only those two tabs are shown
```

### Backend — `Workspace::toolTabs()`

```php
// Returns the configured tabs for a tool, or all available if not configured
$workspace->toolTabs(Tool::Meetings);
// Returns: [['key' => 'overview', 'label' => 'Overview'], ...]
```

### Backend — `ToolController`

```php
// In each tool controller method, tabs come from the workspace config
private function tabs(Request $request, Tool $tool): array
{
    $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);
    $workspace = Workspace::find($workspaceId);

    return $workspace
        ? $workspace->toolTabs($tool)
        : $tool->availableTabs();
}
```

---

## Adding Tabs to `availableTabs()` for an Existing Tool

1. Add the new entry to `availableTabs()` in `app/Enums/Tool.php`:

```php
self::Meetings => [
    // ... existing tabs ...
    ['key' => 'agenda', 'label' => 'Agenda'], // new
],
```

2. Add a new `activeTab === 'tasks'` branch on the tool page.

3. Existing workspace configs that do not include the new `tasks` key will not show it (they keep their saved list). Workspaces with `tabs = null` (all tabs) will show the new tab automatically.

---

## Removing a Tab

1. Remove it from `availableTabs()`.
2. Remove the branch from the tool page.
3. Optionally run a migration or tinker command to clean up saved workspace configs that reference the removed key (the UI will not break — the key is simply not rendered).

---

## Types

```ts
// resources/js/types/tool.ts
export type ToolTab = { key: string; label: string };

export type ToolItem = {
    key: ToolKey;
    label: string;
    description: string;
    icon: string;
    enabled: boolean;
    available_tabs: ToolTab[];  // all possible tabs for this tool
    tabs: ToolTab[];             // currently configured tabs (or all if not restricted)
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
