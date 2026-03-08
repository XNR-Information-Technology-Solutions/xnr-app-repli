# Side Panel Generator

The Side Panel Generator renders a slide-in sheet panel. The panel config (title, description, side, size) comes from PHP — nothing is hardcoded in the component.

---

## File Structure

```
resources/js/generators/side-panel/
  index.tsx    — SidePanelGenerator (the only file)
```

---

## How It Works

```
Backend PHP (ResourceDefinition::sidePanels() or inline const)
  └─ SidePanelDefinition[] → passed as a prop or defined inline
        └─ <SidePanelGenerator panel={...} trigger={...} open={...} onOpenChange={...}>
              └─ <Sheet> slides in from the configured side
                    ├─ <SheetHeader>  title + optional description
                    └─ children       the panel body content
```

---

## Usage

### Uncontrolled — trigger-based

The panel opens when the trigger is clicked. The open state is managed internally.

```tsx
import { SidePanelGenerator } from '@/generators/side-panel';
import type { SidePanelDefinition } from '@/types';

const panels: SidePanelDefinition[] = [
    {
        key: 'create',
        title: 'New Workspace',
        description: 'Fill in the details below.',
        side: 'right',
        size: 'md',
    },
];

<SidePanelGenerator
    panel={panels[0]}
    trigger={<Button>New Workspace</Button>}
>
    <FormGenerator fields={fields} tabs={tabs} ... />
</SidePanelGenerator>
```

### Controlled — external open state

Use this when something other than the trigger needs to open or close the panel — for example, a delete confirmation opened by a row action.

```tsx
const [confirmDelete, setConfirmDelete] = useState(false);

const panels: SidePanelDefinition[] = [
    {
        key: 'delete',
        title: 'Delete Workspace',
        description: 'This action cannot be undone.',
        side: 'right',
        size: 'sm',
    },
];

// In the JSX:
<SidePanelGenerator
    panel={panels[0]}
    open={confirmDelete}
    onOpenChange={setConfirmDelete}
    trigger={
        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
            <Trash2 className="size-4" />
            Delete
        </Button>
    }
>
    <p className="text-sm text-muted-foreground">
        Permanently remove <strong>{workspace.name}</strong>?
    </p>
    <div className="flex flex-col gap-2">
        <Button variant="destructive" onClick={handleDelete}>Delete</Button>
        <Button variant="outline" onClick={() => setConfirmDelete(false)}>Cancel</Button>
    </div>
</SidePanelGenerator>
```

---

## Props

| Prop | Type | Required | Description |
|---|---|---|---|
| `panel` | `SidePanelDefinition` | Yes | Config object |
| `trigger` | `ReactNode` | No | Element that opens the panel. Omit in controlled mode (or include for both trigger and external control). |
| `children` | `ReactNode` | Yes | Panel body content |
| `open` | `boolean` | No | Controlled open state |
| `onOpenChange` | `(open: boolean) => void` | No | Called on open/close |

---

## `SidePanelDefinition` Shape

```ts
type SidePanelDefinition = {
    key: string;
    title: string;
    description?: string;
    side?: 'left' | 'right' | 'top' | 'bottom'; // default: 'right'
    size?: 'sm' | 'md' | 'lg';                   // default: 'md'
};
```

| Size | Max width |
|---|---|
| `sm` | 384 px (`sm:max-w-sm`) |
| `md` | 448 px (`sm:max-w-md`) — default |
| `lg` | 512 px (`sm:max-w-lg`) |

---

## Defining Panels on the Backend

For admin show pages, panels are typically defined as a `const` array directly in the page file (since they are page-specific and not driven by a generic `ResourceDefinition`):

```tsx
// In the page file (TypeScript)
const panels: SidePanelDefinition[] = [
    {
        key: 'delete',
        title: 'Delete Workspace',
        description: 'This action cannot be undone.',
        side: 'right',
        size: 'sm',
    },
    {
        key: 'invite',
        title: 'Invite Dev',
        description: 'Search by name or email.',
        side: 'right',
        size: 'md',
    },
];
```

For generic resource pages, panels come from the backend via `ResourceDefinition::sidePanels()`:

```php
use App\ResourceDefinitions\SidePanel;

public function sidePanels(): array
{
    return [
        SidePanel::make('create')
            ->title('New Client')
            ->description('Fill in the details below.'),

        SidePanel::make('delete')
            ->title('Delete Client')
            ->description('This action cannot be undone.')
            ->size('sm'),
    ];
}
```

See [Resource Definitions — Side Panels](../resource-definitions.md#side-panels) for the full backend API.


---

## File Structure

```
resources/js/generators/side-panel/
  index.tsx    — SidePanelGenerator (the only file)
```

---

## How It Works

```
Backend PHP (ResourceDefinition::sidePanels())
  → [{ key, title, description?, side?, size? }]
    → Inertia prop via toIndex() / toForm()
      → <SidePanelGenerator panel={...} trigger={...}>
          → <Sheet> slides in from the configured side
            → Header renders title + optional description
            → Children render the panel body
```

---

## Usage

### Uncontrolled (trigger-based)

The panel opens when the trigger element is clicked. Open state is managed internally.

```tsx
import { SidePanelGenerator } from '@/generators/side-panel';

// panels comes from the Inertia page props (ResourceDefinition::sidePanels())
const createPanel = panels.find((p) => p.key === 'create');

<SidePanelGenerator panel={createPanel} trigger={<Button>New Client</Button>}>
    <FormGenerator fields={fields} ... />
</SidePanelGenerator>
```

### Controlled (external open state)

Use this when something other than the trigger needs to open or close the panel — for example, opening a "delete confirmation" panel by clicking a row action button.

```tsx
const [open, setOpen] = useState(false);
const deletePanel = panels.find((p) => p.key === 'delete');

<SidePanelGenerator panel={deletePanel} open={open} onOpenChange={setOpen}>
    <p>Are you sure you want to delete this?</p>
    <Button variant="destructive" onClick={handleDelete}>Delete</Button>
</SidePanelGenerator>

// Elsewhere (e.g. table row action):
<Button onClick={() => setOpen(true)}>Delete</Button>
```

---

## Props

| Prop | Type | Required | Description |
|---|---|---|---|
| `panel` | `SidePanelDefinition` | Yes | Config object from `sidePanels()` |
| `trigger` | `ReactNode` | No | Element that opens the panel. Omit in controlled mode. |
| `children` | `ReactNode` | Yes | Panel body content |
| `open` | `boolean` | No | Controlled open state |
| `onOpenChange` | `(open: boolean) => void` | No | Called on open/close in controlled mode |

---

## `SidePanelDefinition` Shape

```ts
type SidePanelDefinition = {
    key: string;
    title: string;
    description?: string;
    side?: 'left' | 'right' | 'top' | 'bottom';
    size?: 'sm' | 'md' | 'lg';
};
```

Size maps to a max-width class:

| Size | Max width |
|---|---|
| `sm` | 384 px (`sm:max-w-sm`) |
| `md` | 448 px (`sm:max-w-md`) — default |
| `lg` | 512 px (`sm:max-w-lg`) |

---

## Defining Panels on the Backend

In your `ResourceDefinition`:

```php
use App\ResourceDefinitions\SidePanel;

public function sidePanels(): array
{
    return [
        SidePanel::make('create')
            ->title('New Client')
            ->description('Fill in the details below.'),

        SidePanel::make('delete')
            ->title('Delete Client')
            ->description('This action cannot be undone.')
            ->size('sm'),
    ];
}
```

The `key` is used to look up the correct panel definition in the frontend:

```tsx
const panel = panels.find((p) => p.key === 'create');
```

See [Resource Definitions — Side Panels](../resource-definitions.md#side-panels) for the full backend API.
