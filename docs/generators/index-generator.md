# Index Generator

The Index Generator renders a complete resource listing page — sortable table, search, filter dropdowns, row-click navigation, and pagination — all driven by backend config. Nothing is hardcoded on the frontend.

---

## File Structure

```
resources/js/generators/index/
  index.tsx            — IndexGenerator entry point; handles state + navigation
  toolbar.tsx          — Search input, filter dropdowns, Create button
  table.tsx            — Sortable table with checkboxes + row open icon
  pagination.tsx       — Previous / page numbers / Next controls
  columns/
    renderer.tsx       — Type registry (reads type string → picks component)
    text.tsx           — Plain string, truncated with tooltip on overflow
    badge.tsx          — Colored pill; color map from backend
    date.tsx           — Locale-formatted date or datetime
    currency.tsx       — Number formatted as currency (e.g. $1,234.56)
    boolean.tsx        — Yes (green) / No (red)
```

---

## How It Works

```
Controller
  ├─ definition->applyIndexQuery($query, $request)   ← applies search / sort / filters
  ├─ $query->paginate(15)->withQueryString()          ← paginated rows
  └─ Inertia::render(page, [resource, data, filters, sort, direction])

page component
  └─ <IndexGenerator resource={resource} data={data} activeFilters={filters} sort={sort} direction={direction} />
        ├─ <Toolbar>     search input + filter dropdowns + create button
        ├─ <Table>       column headers (sortable) + rows + ArrowUpRight icon
        │     └─ <ColumnRenderer>  dispatches each cell to the correct column component
        └─ <Pagination>  page controls + "Showing X–Y of Z" text

Every interaction (search, sort, filter, page) triggers router.get() — fully server-side.
State lives in the URL, so pages are bookmarkable.
```

---

## Frontend Usage

```tsx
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
    { title: 'Workspaces', href: '#' },
];

export default function WorkspacesIndex({ resource, data, filters, sort, direction }: Props) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Workspaces" />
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

---

## Props

| Prop | Type | Required | Description |
|---|---|---|---|
| `resource` | `ResourceIndexConfig` | Yes | Column / filter / action config from `definition->toIndex()` |
| `data` | `PaginatedData` | Yes | Laravel paginator output (`->paginate()->withQueryString()->through(...)`) |
| `activeFilters` | `Record<string, string>` | No | Current filter + search values from the URL. Object keys follow the `filter[name]` format for filters and `search` for the search input. |
| `sort` | `string` | No | Active sort column name |
| `direction` | `'asc' \| 'desc'` | No | Active sort direction |

---

## Backend — `ResourceDefinition` for the Index

### Columns

```php
public function columns(): array
{
    return [
        Column::make('name')
            ->searchable()          // adds field to the search query
            ->sortable(),           // header becomes clickable for sort

        Column::make('industry')
            ->sortable(),

        Column::make('status')
            ->badge([
                'active'   => 'green',
                'inactive' => 'gray',
            ]),

        Column::make('amount')
            ->currency(),           // prefix defaults to '$'

        Column::make('created_at')
            ->date(),               // locale-formatted date

        Column::make('dev_count')
            ->label('Devs')
            ->alignCenter(),
    ];
}
```

### Full Column API

| Method | Description |
|---|---|
| `Column::make(string $name)` | Create a column for a data key |
| `->label(string)` | Override the auto-generated header label |
| `->sortable()` | Makes the column header clickable for server-side sort |
| `->searchable()` | Includes this column in the `LIKE` search query |
| `->hidden()` | Excluded from the table by default |
| `->alignCenter()` | Center-align cell content |
| `->alignRight()` | Right-align cell content |
| `->width(string)` | Set a CSS width on the column (e.g. `'120px'`) |
| `->badge(array $colors)` | Renders a colored pill. Map values to color names: `['active' => 'green', 'inactive' => 'gray']`. Available colors: `green`, `gray`, `blue`, `red`, `yellow`, `purple`, `orange` |
| `->date(?string $format)` | Renders a locale-formatted date |
| `->datetime(?string $format)` | Renders a locale-formatted date + time |
| `->currency(?string $prefix = '$')` | Renders as currency, e.g. `$1,234.56` |
| `->boolean()` | Renders `Yes` (green) or `No` (red) |
| `->prefix(string)` | Prepend a string to the value |
| `->suffix(string)` | Append a string to the value |

### Filters

```php
public function filters(): array
{
    return [
        Filter::make('status')
            ->label('Status')
            ->options([
                ['label' => 'Active',   'value' => 'active'],
                ['label' => 'Inactive', 'value' => 'inactive'],
            ]),

        Filter::make('role')
            ->label('Role')
            ->options([
                ['label' => 'User',       'value' => 'user'],
                ['label' => 'Superadmin', 'value' => 'superadmin'],
            ]),
    ];
}
```

| Method | Description |
|---|---|
| `Filter::make(string $name)` | Must match the database column name |
| `->label(string)` | Dropdown placeholder text |
| `->options(array)` | Each option: `['label' => '...', 'value' => '...']` |

---

## Backend — Controller Pattern

This is the exact pattern used throughout the application:

```php
public function index(Request $request): Response
{
    $definition = WorkspaceDefinition::make();

    // Build the base query (add eager loads or computed columns here).
    $query = Workspace::query()->withCount('users as dev_count');

    // Applies search (LIKE on searchable columns), sort, and filters.
    $definition->applyIndexQuery($query, $request);

    // Paginate and map each row to a plain array.
    $data = $query
        ->paginate(15)
        ->withQueryString()
        ->through(fn (Workspace $workspace) => [
            'id'        => $workspace->id,   // keep for React keys
            'slug'      => $workspace->slug, // required when showUrl uses :slug
            'name'      => $workspace->name,
            'industry'  => $workspace->industry,
            'status'    => $workspace->status,
            'dev_count' => $workspace->dev_count,
        ]);

    // Merge the definition config with runtime URLs.
    $resource = array_merge($definition->toIndex(), [
        // Without showUrl — row click is disabled.
        // With showUrl — clicking a row navigates to the show page.
        // Use ':slug' when the model uses slug-based route binding (preferred).
        // Use ':id' only for models that do not have a slug.
        'showUrl' => urldecode(route('admin.workspaces.show', ['workspace' => ':slug'])),
    ]);

    // Normalise active filters for the frontend (filter[name] key format).
    $activeFilters = array_merge(
        $request->only('search'),
        collect($request->input('filter', []))
            ->mapWithKeys(fn ($value, $key) => ["filter[{$key}]" => $value])
            ->all(),
    );

    return Inertia::render('admin/workspaces/index', [
        'resource'  => $resource,
        'data'      => $data,
        'filters'   => array_filter($activeFilters, fn ($v) => filled($v)),
        'sort'      => $request->input('sort'),
        'direction' => $request->input('direction', 'asc'),
    ]);
}
```

> `showUrl` is optional. Omit it if the resource has no show page — the row click icon will not render.

---

## Row Navigation (Show Page)

When `showUrl` is set on the `resource`, each row shows an `ArrowUpRight` icon on the right. Clicking the row or the icon navigates to the show page.

The frontend resolves placeholders from the row data:

```php
// Slug-based model (preferred) — use ':slug'
'showUrl' => urldecode(route('admin.workspaces.show', ['workspace' => ':slug']))
// Becomes: /admin/workspaces/acme-corp, /admin/workspaces/neon-labs, etc.

// Numeric ID model (no slug) — use ':id'
'showUrl' => urldecode(route('admin.things.show', ['thing' => ':id']))
// Becomes: /admin/things/1, /admin/things/2, etc.
```

The row data array **must** include the field that matches the placeholder:

```php
->through(fn ($model) => [
    'id'   => $model->id,   // keep for React keys + :id placeholder
    'slug' => $model->slug, // required when using :slug placeholder
])
```

> All models in this application that appear in URLs use slug-based binding. Always include `slug` in row data and use `:slug` in `showUrl` unless the model has no slug.

---

## Search

The search bar appears automatically when at least one column has `->searchable()`.

Search is debounced (300 ms) and triggers `router.get()` with `?search=term`. The `applyIndexQuery()` method runs a `LIKE` query across all searchable columns.

---

## Sorting

Columns with `->sortable()` render a clickable header with sort icons (`ChevronUp` / `ChevronDown` / `ChevronsUpDown`). Clicking toggles `asc` → `desc` → `asc`. The sort key and direction are preserved in the URL.

---

## Adding a New Column Type

**1. Create the component** in `resources/js/generators/index/columns/`:

```tsx
// resources/js/generators/index/columns/avatar.tsx
import type { ColumnProps } from './renderer';

export function AvatarColumn({ value }: ColumnProps) {
    return (
        <img
            src={String(value)}
            className="size-8 rounded-full object-cover"
            alt=""
        />
    );
}
```

**2. Register it** in `renderer.tsx` — one line:

```tsx
import { AvatarColumn } from './avatar';

const columnRegistry = {
    // ...existing types...
    avatar: AvatarColumn,
};
```

**3. Use it in PHP:**

```php
Column::make('avatar_url')->label('Avatar')->type('avatar'),
// Or for built-in shorthand methods, add one to Column.php:
public function avatar(): static
{
    $this->type = 'avatar';
    return $this;
}
// Then: Column::make('avatar_url')->avatar()
```

No router, no page changes needed.


---

## File Structure

```
resources/js/generators/index/
  index.tsx            — IndexGenerator entry point (orchestrator)
  toolbar.tsx          — Search input + filter dropdowns + Create button
  table.tsx            — Sortable table with column headers and row actions
  pagination.tsx       — Previous / Next / page number controls
  columns/
    renderer.tsx       — Registry dispatcher (reads type → picks component)
    text.tsx           — Plain text, truncated with tooltip
    badge.tsx          — Colored pill badge
    date.tsx           — date, datetime (locale-formatted)
    currency.tsx       — Number formatted as currency
    boolean.tsx        — Yes / No with color
```

---

## How It Works

```
Backend PHP (ResourceDefinition::toIndex())
  → JSON column/filter/action config
    → Inertia prop to the index page (alongside paginated rows)
      → <IndexGenerator> reads config + rows
        → <Toolbar> renders search + filters + create button
        → <Table> renders column headers (sortable) + rows
          → <ColumnRenderer> picks the right component per cell
        → <Pagination> renders page controls
```

All sort/search/filter state is managed server-side via `router.get()` (Inertia). Navigation updates the URL query string — bookmarkable and shareable.

---

## Usage

```tsx
import { IndexGenerator } from '@/generators/index';

// All props come from the Inertia page (ResourceDefinition::toIndex())
export default function ResourceIndex({ config, rows, meta }) {
    return (
        <IndexGenerator
            config={config}
            rows={rows}
            meta={meta}
        />
    );
}
```

---

## Props

| Prop | Type | Required | Description |
|---|---|---|---|
| `config` | `ResourceIndexConfig` | Yes | Column/filter/action config from `toIndex()` |
| `rows` | `PaginatedResponse` | Yes | Laravel paginator output |
| `meta.currentSort` | `string \| null` | Yes | Active sort column key |
| `meta.currentDirection` | `'asc' \| 'desc'` | Yes | Sort direction |
| `meta.currentSearch` | `string` | Yes | Current search query |
| `meta.currentFilters` | `Record<string, string>` | Yes | Active filter values |

---

## Column Types

Configure the type on the backend with `Column::make()->type()`:

| Type | Renders | Backend class |
|---|---|---|
| `text` (default) | Plain string | `Column::make('name')` |
| `badge` | Colored pill — map values to colors via `->badgeColors()` | `Column::make('status')->type('badge')` |
| `date` | Locale date e.g. `Feb 23, 2026` | `Column::make('created_at')->type('date')` |
| `datetime` | Date + time | `Column::make('updated_at')->type('datetime')` |
| `currency` | `$1,234.56` | `Column::make('amount')->type('currency')` |
| `boolean` | `Yes` (green) / `No` (red) | `Column::make('is_active')->type('boolean')` |

---

## Adding a New Column Type

**1. Create the component** in `resources/js/generators/index/columns/`:

```tsx
// resources/js/generators/index/columns/image.tsx
import type { ColumnProps } from './renderer';

export function ImageColumn({ value }: ColumnProps) {
    return <img src={String(value)} className="size-8 rounded-full object-cover" />;
}
```

**2. Register it** in `renderer.tsx` — one line:

```tsx
import { ImageColumn } from './image';

const columnRegistry = {
    // ... existing types ...
    image: ImageColumn,
};
```

**3. Use it on the backend:**

```php
Column::make('avatar')->type('image'),
```

No other changes needed.

---

## Sortable Columns

A column becomes sortable when `->sortable()` is called on the backend:

```php
Column::make('created_at')->type('date')->sortable(),
```

Clicking the column header triggers a server-side sort via Inertia. The current sort key and direction are preserved in the URL.

---

## Searchable Columns

Mark columns as searchable on the backend:

```php
Column::make('name')->searchable(),
Column::make('email')->searchable(),
```

The search bar in the toolbar appears automatically when at least one column is searchable. The search is applied server-side in `ResourceDefinition::applyIndexQuery()`.
