# Generators — Overview

Generators are config-driven UI components. You define everything in PHP, and the generator renders the complete UI automatically. No HTML is written in page components.

---

## Available Generators

| Generator | Import path | Purpose |
|---|---|---|
| [Index Generator](./index-generator.md) | `@/generators/index` | Sortable table with search, filters, and pagination |
| [Form Generator](./form-generator.md) | `@/generators/form` | Create / edit forms with fields, grid layout, and tabs |
| [Side Panel Generator](./side-panel-generator.md) | `@/generators/side-panel` | Slide-in sheet, trigger or controlled |
| [Tab Generator](./tab-generator.md) | `@/generators/tab` | Tab bar for forms, show pages, and tool pages |

---

## How It All Fits Together

```
ResourceDefinition (PHP)
  ├── columns()     → IndexGenerator (table)
  ├── filters()     → IndexGenerator (toolbar dropdowns)
  ├── fields()      → FormGenerator (form inputs)
  ├── tabs()        → TabGenerator (inside FormGenerator)
  └── sidePanels()  → SidePanelGenerator (slide-in sheets)
```

1. Create a `ResourceDefinition` class in `app/ResourceDefinitions/`.
2. Call `$definition->toIndex()` or `$definition->toForm()` in the controller.
3. Return the config as an Inertia prop.
4. Drop the matching generator into the page — done.

---

## Creating an Index Page (step-by-step)

### 1 — Create the Definition

```php
// app/ResourceDefinitions/Admin/ClientDefinition.php
namespace App\ResourceDefinitions\Admin;

use App\ResourceDefinitions\Columns\Column;
use App\ResourceDefinitions\Filter;
use App\ResourceDefinitions\ResourceDefinition;

class ClientDefinition extends ResourceDefinition
{
    public function singularLabel(): string { return 'Client'; }
    public function pluralLabel(): string   { return 'Clients'; }

    public function fields(): array { return []; }

    public function columns(): array
    {
        return [
            Column::make('name')->searchable()->sortable(),
            Column::make('industry')->sortable(),
            Column::make('status')->badge([
                'active'   => 'green',
                'inactive' => 'gray',
            ]),
            Column::make('dev_count')->label('Devs')->alignCenter(),
        ];
    }

    public function filters(): array
    {
        return [
            Filter::make('status')->label('Status')->options([
                ['label' => 'Active',   'value' => 'active'],
                ['label' => 'Inactive', 'value' => 'inactive'],
            ]),
        ];
    }
}
```

### 2 — Write the Controller

```php
public function index(Request $request): Response
{
    $definition = ClientDefinition::make();

    $query = Client::query()->withCount('users as dev_count');
    $definition->applyIndexQuery($query, $request);

    $data = $query
        ->paginate(15)
        ->withQueryString()
        ->through(fn (Client $client) => [
            'id'        => $client->id,
            'name'      => $client->name,
            'industry'  => $client->industry,
            'status'    => $client->status,
            'dev_count' => $client->dev_count,
        ]);

    $resource = array_merge($definition->toIndex(), [
        'showUrl' => urldecode(route('admin.clients.show', ['client' => ':id'])),
    ]);

    $activeFilters = array_merge(
        $request->only('search'),
        collect($request->input('filter', []))
            ->mapWithKeys(fn ($value, $key) => ["filter[{$key}]" => $value])
            ->all(),
    );

    return Inertia::render('admin/clients/index', [
        'resource'  => $resource,
        'data'      => $data,
        'filters'   => array_filter($activeFilters, fn ($v) => filled($v)),
        'sort'      => $request->input('sort'),
        'direction' => $request->input('direction', 'asc'),
    ]);
}
```

### 3 — Write the Page Component

```tsx
// resources/js/pages/admin/clients/index.tsx
import { Head } from '@inertiajs/react';
import { IndexGenerator } from '@/generators/index';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, ResourceIndexConfig, PaginatedData } from '@/types';

type Props = {
    resource: ResourceIndexConfig;
    data: PaginatedData;
    filters: Record<string, string>;
    sort?: string;
    direction?: 'asc' | 'desc';
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '#' },
    { title: 'Clients', href: '#' },
];

export default function ClientsIndex({ resource, data, filters, sort, direction }: Props) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Clients" />
            <div className="p-6">
                <IndexGenerator
                    resource={resource}
                    data={data}
                    activeFilters={filters}
                    sort={sort}
                    direction={direction}
                />
            </div>
        </AppLayout>
    );
}
```

That is all. Search, filters, sort, pagination, and row navigation to the show page all work.

---

## Adding a New Field Type

1. Create `resources/js/generators/form/fields/my-type.tsx`
2. Register it in `renderer.tsx` — one line
3. Create `app/ResourceDefinitions/Fields/MyTypeField.php`

See [Form Generator — Adding a New Field Type](./form-generator.md#adding-a-new-field-type).

---

## Adding a New Column Type

1. Create `resources/js/generators/index/columns/my-type.tsx`
2. Register it in `renderer.tsx` — one line
3. Use `->type('my-type')` on a `Column` in PHP

See [Index Generator — Adding a New Column Type](./index-generator.md#adding-a-new-column-type).


| Generator | File | Purpose |
|---|---|---|
| [Form Generator](./form-generator.md) | `generators/form/` | Create / edit forms with field grid, tabs, validation |
| [Index Generator](./index-generator.md) | `generators/index/` | Resource listing with table, search, filters, pagination |
| [Side Panel Generator](./side-panel-generator.md) | `generators/side-panel/` | Slide-in sheet panel (trigger or controlled) |
| [Tab Generator](./tab-generator.md) | `generators/tab/` | Tab nav bar for forms, show pages, and tool pages |

---

## Quick Start

### Adding a Form to a Page

```tsx
import { FormGenerator } from '@/generators/form';
import { useForm } from '@inertiajs/react';

export default function CreateContact({ fields, tabs }) {
    const form = useForm({ name: '', email: '' });

    return (
        <FormGenerator
            fields={fields}
            tabs={tabs}
            data={form.data}
            errors={form.errors}
            processing={form.processing}
            onChange={(name, value) => form.setData(name, value)}
            onSubmit={() => form.post('/contacts')}
            cancelUrl="/contacts"
        />
    );
}
```

### Adding an Index Page

```tsx
import { IndexGenerator } from '@/generators/index';

export default function ContactsIndex({ config, rows, meta }) {
    return <IndexGenerator config={config} rows={rows} meta={meta} />;
}
```

### Adding a Side Panel

```tsx
import { SidePanelGenerator } from '@/generators/side-panel';
import type { SidePanelDefinition } from '@/types';

const panels: SidePanelDefinition[] = [
    { key: 'create', title: 'New Contact', description: 'Fill in the details.', side: 'right', size: 'md' },
];

<SidePanelGenerator panel={panels[0]} trigger={<Button>New Contact</Button>}>
    <FormGenerator ... />
</SidePanelGenerator>
```

### Adding Tabs to a Tool Page

```tsx
import { TabGenerator } from '@/generators/tab';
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

---

## Backend — ResourceDefinition

Most generator config comes from a `ResourceDefinition` class. See [Resource Definitions](../resource-definitions.md) for the full PHP API.

```php
// app/ResourceDefinitions/Meetings/MeetingDefinition.php
class MeetingDefinition extends ResourceDefinition
{
    public function fields(): array
    {
        return [
            TextField::make('name')->label('Full Name')->span(2),
            TextField::make('email')->type('email'),
        ];
    }

    public function tabs(): array
    {
        return [
            Tab::make('general')->label('General'),
            Tab::make('notes')->label('Notes'),
        ];
    }

    public function sidePanels(): array
    {
        return [
            SidePanel::make('create')->title('New Contact'),
        ];
    }
}
```

---

## Tool Pages

Tool pages use `TabGenerator` directly (not via `ResourceDefinition`) because the tab list is workspace-configurable by the superadmin. See [Tool Tabs](../tool-tabs.md) for details.

---

## Adding a New Field Type

1. Create the component in `resources/js/generators/form/fields/`
2. Register it in `renderer.tsx` (one line)
3. Create the matching PHP class in `app/ResourceDefinitions/Fields/`

See [Form Generator — Adding a New Field Type](./form-generator.md#adding-a-new-field-type) for the step-by-step guide.

---

## Adding a New Column Type

1. Create the component in `resources/js/generators/index/columns/`
2. Register it in `renderer.tsx` (one line)
3. Use `->type('your-type')` on a `Column` backend definition

See [Index Generator — Adding a New Column Type](./index-generator.md#adding-a-new-column-type) for the step-by-step guide.
