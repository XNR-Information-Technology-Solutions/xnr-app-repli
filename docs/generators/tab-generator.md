# Tab Generator

The Tab Generator renders a tab navigation bar. It is used inside `FormGenerator` (tabs come from `ResourceDefinition::tabs()`) and directly on plugin pages and show pages.

Tabs are defined entirely on the backend via `ResourceDefinition::tabs()`. Adding a tab in PHP is all that is needed — the frontend picks it up automatically.

---

## File Structure

```
resources/js/generators/tab/
  index.tsx    — TabGenerator (the only file — tabs are simple)
```

---

## How It Works

```
Backend PHP (ResourceDefinition::tabs())
  → [{ key, label, badge? }]
    → Inertia prop (passed through FormGenerator or manually)
      → <TabGenerator> renders the tab nav bar
        → Parent receives the active tab key via the render prop
          → Parent decides what to render for each tab
```

`TabGenerator` uses a **render prop** pattern. It owns the tab nav and active state, but the parent owns the content. This keeps it flexible — the same `TabGenerator` works for forms, show views, settings, or any other tabbed layout.

---

## Usage with FormGenerator

When `tabs` are passed to `FormGenerator`, it handles everything internally:

```tsx
<FormGenerator
    fields={fields}
    tabs={tabs}
    // ... other props
/>
```

Fields are automatically filtered to the active tab using their `tab` key.

---

## Standalone Usage

Use `TabGenerator` directly when you need tabs outside a form:

```tsx
import { TabGenerator } from '@/generators/tab';

export default function ShowPost({ post, tabs }) {
    return (
        <TabGenerator tabs={tabs} defaultTab="overview">
            {(activeTab) => (
                <>
                    {activeTab === 'overview' && <PostOverview post={post} />}
                    {activeTab === 'activity' && <PostActivity post={post} />}
                    {activeTab === 'settings' && <PostSettings post={post} />}
                </>
            )}
        </TabGenerator>
    );
}
```

---

## Props

| Prop | Type | Required | Description |
|---|---|---|---|
| `tabs` | `TabDefinition[]` | Yes | Tab config from `ResourceDefinition::tabs()` |
| `children` | `(activeTab: string) => ReactNode` | Yes | Render prop — receives the active tab key |
| `defaultTab` | `string` | No | Tab key to activate on mount (defaults to first tab) |

---

## `TabDefinition` Shape

This is what the backend sends per tab:

```ts
type TabDefinition = {
    key: string;       // unique identifier, used to match fields
    label: string;     // display text in the tab bar
    badge?: number;    // optional count shown as a pill next to the label
};
```

---

## Defining Tabs on the Backend

In your `ResourceDefinition`:

```php
public function tabs(): array
{
    return [
        Tab::make('general')->label('General'),
        Tab::make('seo')->label('SEO'),
        Tab::make('advanced')->label('Advanced')->badge(3),
    ];
}
```

Then assign fields to tabs:

```php
public function fields(): array
{
    return [
        TextField::make('title')->tab('general'),
        TextField::make('content')->tab('general')->span(3),
        TextField::make('meta_title')->tab('seo'),
        TextField::make('meta_description')->tab('seo')->span(3),
        ToggleField::make('no_index')->tab('advanced'),
    ];
}
```

Fields without a `->tab()` assignment are shown when there are no tabs, or on all tabs.

---

## Empty Tabs Fallback

If no tabs are defined (`tabs()` returns `[]`), `TabGenerator` renders nothing and passes an empty string to the render prop. `FormGenerator` handles this gracefully — all fields just render in the grid without any tab nav.
