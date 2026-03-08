# Sidebar Navigation

The sidebar is built from two different sources depending on the role of the logged-in user.

---

## Overview

| Role | Nav Source |
|---|---|
| Superadmin | Hardcoded in `app-sidebar.tsx` |
| Dev (user) | Built dynamically by `App\Navigation` from workspace plugins |

---

## How the Dev Nav Works

```
Workspace::enabledPlugins()            — all Plugin enum cases enabled for the workspace
Navigation::forWorkspace($workspace)   — builds NavGroup / NavItem objects
HandleInertiaRequests                  — shares result as lazy `nav` prop
app-sidebar.tsx                        — receives nav, renders one NavMain per group
```

When a dev selects a workspace and visits any page, `HandleInertiaRequests` calls `Navigation::forWorkspace()` lazily and shares the result as the `nav` Inertia prop. The sidebar reads this prop and renders it.

---

## `Navigation::forWorkspace()`

Located at `app/Navigation.php`. This is the only place that builds the dev sidebar.

```php
public static function forWorkspace(Workspace $workspace): array
{
    $groups = [];

    // Every dev always sees the Platform group.
    $groups[] = NavGroup::make('Platform')->items([
        NavItem::make('Dashboard')->href(route('dashboard'))->icon('layout-grid'),
    ]);

    // One item per enabled plugin.
    $pluginItems = $workspace->enabledPlugins()
        ->map(fn (Plugin $plugin) => NavItem::make($plugin->label())
            ->href(route($plugin->routeName()))
            ->icon($plugin->icon())
        )
        ->values()
        ->all();

    if (! empty($pluginItems)) {
        $groups[] = NavGroup::make('Plugins')->items($pluginItems);
    }

    return array_map(fn (NavGroup $group) => $group->toArray(), $groups);
}
```

---

## Adding a Static Item to the Platform Group

Open `app/Navigation.php` and add a `NavItem` to the Platform group:

```php
$groups[] = NavGroup::make('Platform')->items([
    NavItem::make('Dashboard')->href(route('dashboard'))->icon('layout-grid'),
    NavItem::make('Reports')->href(route('reports.index'))->icon('bar-chart-3'), // new
]);
```

Then register the icon in `app-sidebar.tsx`:

```ts
const iconMap: Record<string, LucideIcon> = {
    // ... existing ...
    'bar-chart-3': BarChart3, // add this if not already present
};
```

---

## Adding a New Nav Group

```php
// In Navigation::forWorkspace():
$groups[] = NavGroup::make('My Section')->items([
    NavItem::make('Feature One')->href(route('feature-one.index'))->icon('layout-grid'),
    NavItem::make('Feature Two')->href(route('feature-two.index'))->icon('receipt'),
]);
```

Groups appear in the sidebar in the order they are added to `$groups`.

---

## NavGroup & NavItem API

### `NavGroup`

```php
NavGroup::make('Group Label')          // creates the group
    ->items([...NavItem objects...]);  // sets the items
```

### `NavItem`

```php
NavItem::make('Label')           // display text
    ->href(route('name'))        // destination (always use named routes)
    ->icon('lucide-icon-name');  // icon key from the iconMap (see below)
```

---

## Icon Keys

Icons are sent from PHP as kebab-case strings. They are resolved to Lucide React components in `app-sidebar.tsx` via the `iconMap`.

Currently registered keys:

| Key | Lucide Component |
|---|---|
| `bar-chart-3` | `BarChart3` |
| `book-open` | `BookOpen` |
| `file-text` | `FileText` |
| `folder-open` | `FolderOpen` |
| `layout-dashboard` | `LayoutDashboard` |
| `layout-grid` | `LayoutGrid` |
| `receipt` | `Receipt` |
| `users` | `Users` |
| `users-round` | `UsersRound` |

To add a new icon:

1. Use the new key string in `NavItem::icon('my-icon')`.
2. Open `resources/js/components/app-sidebar.tsx` and add it to `iconMap`:

```ts
import { MyIcon } from 'lucide-react';

const iconMap: Record<string, LucideIcon> = {
    // ...
    'my-icon': MyIcon,
};
```

---

## The Account Group (Invitations Badge)

The Account group is hardcoded in `app-sidebar.tsx` and always appears for dev users. It contains the **Invitations** link. A badge shows the count of pending invitations, shared as `pendingInvitationsCount` from `HandleInertiaRequests`.

To add more items to the Account group, edit the `NavMain` block in `app-sidebar.tsx`:

```tsx
<NavMain
    items={[
        {
            title: 'Invitations',
            href: invitations().url,
            icon: Mail,
            badge: pendingInvitationsCount > 0 ? pendingInvitationsCount : undefined,
        },
        // add new items here
    ]}
    label="Account"
/>
```

---

## Superadmin Sidebar

The superadmin sidebar is built entirely in `app-sidebar.tsx` and does not use `Navigation::forWorkspace()`. To add an item to the admin nav:

```tsx
<NavMain
    items={[
        { title: 'Dashboard', href: dashboard(), icon: LayoutGrid },
    ]}
/>
<NavMain
    items={[
        { title: 'User Management', href: adminUsers(), icon: ShieldCheck },
        { title: 'Workspaces', href: adminWorkspaces(), icon: Building2 },
        // add new admin items here
    ]}
    label="Admin"
/>
```

Import the Wayfinder action for the route and add it to the list.

---

## Workspace Context Banner

When a dev has selected a workspace, the sidebar shows a banner at the top of the content area with the workspace name and a "Switch workspace" button. This is rendered directly in `app-sidebar.tsx` using `currentWorkspace` from the Inertia shared props. It is not driven by `Navigation` — do not change it from `Navigation.php`.

---

## Shared Props

`HandleInertiaRequests` shares these navigation-related props on every page:

| Prop | Type | Who sees it |
|---|---|---|
| `nav` | `NavGroupData[]` | Dev users only (empty array for superadmin) |
| `currentWorkspace` | `{ id, name, industry } \| null` | Dev users with an active workspace |
| `pendingInvitationsCount` | `number` | Dev users (superadmin always gets 0) |
| `sidebarOpen` | `boolean` | Everyone (persisted in cookie) |

---

## `NavGroupData` Type (Frontend)

```ts
// resources/js/types/navigation.ts
export type NavItemData = {
    title: string;
    href: string;
    icon?: string;
};

export type NavGroupData = {
    label: string;
    items: NavItemData[];
};
```

---

## `NavMain` Component

Located at `resources/js/components/nav-main.tsx`. Renders a single sidebar group with a label and a list of nav items. Used for every group in the sidebar (both admin and dev).

```tsx
<NavMain
    label="My Section"
    items={[
        { title: 'Page One', href: route(), icon: MyIcon },
    ]}
/>
```

`icon` must be a Lucide React component reference (not a string) when used directly from `app-sidebar.tsx`. Only the server-driven nav (from `NavGroupData`) uses string icon keys that go through `resolveIcon()`.
