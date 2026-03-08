# Form Generator

The Form Generator renders a complete create/edit form from backend config. Every field type, label, placeholder, validation rule, tab assignment, and grid span comes from the `ResourceDefinition` — nothing is written in the frontend.

---

## File Structure

```
resources/js/generators/form/
  index.tsx            — FormGenerator entry point (orchestrator)
  field-grid.tsx       — 3-column responsive grid layout
  form-actions.tsx     — Submit + Cancel button row
  fields/
    renderer.tsx       — Type registry (reads type string → picks component)
    field-wrapper.tsx  — Shared label / helper text / error wrapper
    text.tsx           — text, email, password, tel, url inputs
    textarea.tsx       — textarea
    select.tsx         — select, multiselect
    number.tsx         — number, currency
    date.tsx           — date, datetime
    toggle.tsx         — toggle switch, checkbox
```

---

## How It Works

```
Controller
  └─ Inertia::render(page, $definition->toForm('create'))

page component
  └─ <FormGenerator fields={fields} tabs={tabs} ...handlers />
        ├─ (with tabs)    <TabGenerator> slices fields by tab key
        ├─ (without tabs) <FieldGrid> lays all fields in a 3-col grid
        │     └─ <FieldRenderer> picks the right component for each field type
        │           └─ <FieldWrapper> renders label, helper text, error
        └─ <FormActions> Submit + Cancel buttons
```

---

## Usage

```tsx
import { FormGenerator } from '@/generators/form';
import { useForm } from '@inertiajs/react';
import type { FieldDefinition, TabDefinition } from '@/types';

type Props = {
    fields: FieldDefinition[];
    tabs: TabDefinition[];
};

export default function CreateWorkspace({ fields, tabs }: Props) {
    const form = useForm<Record<string, unknown>>({});

    return (
        <FormGenerator
            fields={fields}
            tabs={tabs}
            values={form.data}
            errors={form.errors}
            processing={form.processing}
            onChange={(name, value) => form.setData(name as never, value as never)}
            onSubmit={(e) => { e.preventDefault(); form.post('/resource/workspace'); }}
            cancelUrl="/resource/workspace"
        />
    );
}
```

---

## Props

| Prop | Type | Required | Description |
|---|---|---|---|
| `fields` | `FieldDefinition[]` | Yes | Field config from `definition->toForm()` |
| `tabs` | `TabDefinition[]` | Yes | Tab config (empty array if no tabs) |
| `values` | `Record<string, unknown>` | Yes | Current form values |
| `errors` | `Record<string, string>` | Yes | Validation errors from Laravel (keyed by field name) |
| `onChange` | `(name: string, value: unknown) => void` | Yes | Called on every field change |
| `onSubmit` | `(e: React.FormEvent) => void` | Yes | Called on form submit |
| `processing` | `boolean` | No | Disables the submit button while the request is in-flight |
| `submitLabel` | `string` | No | Submit button text (default: `'Save'`) |
| `cancelUrl` | `string` | No | URL for the Cancel button. Omit to hide it. |

---

## Backend — Defining Fields

```php
use App\ResourceDefinitions\Fields\TextField;
use App\ResourceDefinitions\Fields\SelectField;
use App\ResourceDefinitions\Fields\ToggleField;
use App\ResourceDefinitions\Fields\TextareaField;
use App\ResourceDefinitions\Fields\DateField;
use App\ResourceDefinitions\Fields\NumberField;

public function fields(): array
{
    return [
        TextField::make('name')
            ->label('Client Name')
            ->required()
            ->span(3),              // full-width (3 of 3 columns)

        TextField::make('email')
            ->type('email'),

        TextField::make('phone')
            ->type('tel'),

        TextField::make('website')
            ->type('url'),

        SelectField::make('status')
            ->options([
                ['label' => 'Active',   'value' => 'active'],
                ['label' => 'Inactive', 'value' => 'inactive'],
            ])
            ->required(),

        TextareaField::make('notes')
            ->span(3),

        ToggleField::make('featured'),

        DateField::make('joined_at')
            ->label('Joined'),
    ];
}
```

### Common Field Options (all types)

```php
TextField::make('name')
    ->label('Full Name')           // override auto-generated label
    ->placeholder('John Doe')
    ->required()
    ->disabled()
    ->readonly()
    ->helperText('Used for billing')
    ->default('draft')
    ->tab('general')               // assign to a tab (must match a Tab key)
    ->span(2)                      // 1–3 column grid span (default 1)
    ->onlyOnCreate()               // field only shows on create form
    ->onlyOnEdit()                 // field only shows on edit form
    ->rules(['min:3', 'max:255']); // extra Laravel validation rules
```

### All Field Types

| Class | Input type | Notes |
|---|---|---|
| `TextField` | `text` | Default; also used as base for `email`, `tel`, `url` via `->type()` |
| `TextareaField` | `textarea` | Multi-line text |
| `SelectField` | `select` | Pass `->options([...])` |
| `NumberField` | `number` | Accepts `->min()`, `->max()`, `->step()` |
| `DateField` | `date` | Use `->asDatetime()` for datetime picker |
| `ToggleField` | `toggle` | Boolean on/off switch |

---

## Grid Layout

Fields are placed in a 3-column grid. Control width with `->span()`:

```php
TextField::make('title')->span(3),     // full width
TextField::make('first_name')->span(2), // 2/3 width
TextField::make('last_name'),           // default: 1 column
```

---

## Tabs

Tabs split a long form into sections. Assign a field to a tab with `->tab('key')`:

```php
public function tabs(): array
{
    return [
        Tab::make('general')->label('General'),
        Tab::make('contact')->label('Contact'),
        Tab::make('notes')->label('Notes'),
    ];
}

public function fields(): array
{
    return [
        TextField::make('name')->tab('general')->span(3),
        TextField::make('email')->tab('contact'),
        TextField::make('phone')->tab('contact'),
        TextareaField::make('notes')->tab('notes')->span(3),
    ];
}
```

Fields with no `->tab()` assignment default to the first tab. `FormGenerator` handles all tab switching internally via `TabGenerator`.

---

## `FieldWrapper`

All field components use `FieldWrapper` to render the label, required star, helper text, and error consistently. When building a custom field:

```tsx
import { FieldWrapper } from './field-wrapper';

export function MyField({ field, value, onChange, error }: FieldProps) {
    return (
        <FieldWrapper field={field} error={error}>
            <input value={String(value)} onChange={(e) => onChange(field.name, e.target.value)} />
        </FieldWrapper>
    );
}

// For toggle-style fields where the label sits beside the control:
<FieldWrapper field={field} error={error} showLabel={false}>
    <div className="flex items-center gap-3">
        <Switch />
        <Label>{field.label}</Label>
    </div>
</FieldWrapper>
```

---

## Adding a New Field Type

**1. Create the component** in `resources/js/generators/form/fields/`:

```tsx
// resources/js/generators/form/fields/rich-text.tsx
import type { FieldProps } from './renderer';
import { FieldWrapper } from './field-wrapper';

export function RichTextField({ field, value, onChange, error }: FieldProps) {
    return (
        <FieldWrapper field={field} error={error}>
            {/* your editor component */}
        </FieldWrapper>
    );
}
```

**2. Register it** in `renderer.tsx` — one line:

```tsx
import { RichTextField } from './rich-text';

const fieldRegistry = {
    // ...existing types...
    'rich-text': RichTextField,
};
```

**3. Create the backend field class** in `app/ResourceDefinitions/Fields/`:

```php
class RichTextField extends Field
{
    protected string $type = 'rich-text';
}
```

Done. The field works on create forms, edit forms, and inside tabs — no other changes needed.


---

## File Structure

```
resources/js/generators/form/
  index.tsx            — FormGenerator entry point (orchestrator)
  field-grid.tsx       — 3-column responsive grid layout
  form-actions.tsx     — Submit + Cancel button bar
  fields/
    renderer.tsx       — Registry dispatcher (reads type → picks component)
    field-wrapper.tsx  — Shared label / helper text / error wrapper
    text.tsx           — text, email, password, tel, url
    textarea.tsx       — textarea
    select.tsx         — select, multiselect
    number.tsx         — number, currency
    date.tsx           — date, datetime
    toggle.tsx         — toggle, checkbox
```

---

## How It Works

```
Backend PHP (ResourceDefinition::toForm())
  → JSON array of field configs
    → Inertia prop to the create/edit page
      → <FormGenerator> reads the config
        → <FieldGrid> lays out fields in a 3-column grid
          → <FieldRenderer> picks the right component from the registry
            → Individual field component renders the input
              → <FieldWrapper> wraps label, helper text, and error
```

---

## Usage

```tsx
import { FormGenerator } from '@/generators/form';
import { useForm } from '@inertiajs/react';

// fields comes from the Inertia page props (ResourceDefinition::toForm())
export default function CreatePost({ fields }) {
    const form = useForm({ title: '', status: '' });

    return (
        <FormGenerator
            fields={fields}
            data={form.data}
            errors={form.errors}
            processing={form.processing}
            onChange={(name, value) => form.setData(name, value)}
            onSubmit={() => form.post('/resource/post')}
            cancelUrl="/resource/post"
        />
    );
}
```

---

## Props

| Prop | Type | Required | Description |
|---|---|---|---|
| `fields` | `FieldDefinition[]` | Yes | Config from `ResourceDefinition::toForm()` |
| `data` | `Record<string, unknown>` | Yes | Current form values |
| `errors` | `Record<string, string>` | Yes | Validation errors from Laravel |
| `onChange` | `(name, value) => void` | Yes | Called on every field change |
| `onSubmit` | `() => void` | Yes | Called when the form is submitted |
| `processing` | `boolean` | Yes | Disables submit button during request |
| `cancelUrl` | `string` | Yes | URL for the Cancel button |
| `tabs` | `TabDefinition[]` | No | Enables tab navigation (from `ResourceDefinition::tabs()`) |
| `defaultTab` | `string` | No | Tab key to activate by default |

---

## Adding a New Field Type

**1. Create the component** in `resources/js/generators/form/fields/`:

```tsx
// resources/js/generators/form/fields/rich-text.tsx
import type { FieldProps } from './renderer';
import { FieldWrapper } from './field-wrapper';

export function RichTextField({ field, value, onChange, error }: FieldProps) {
    return (
        <FieldWrapper field={field} error={error}>
            {/* your editor component */}
        </FieldWrapper>
    );
}
```

**2. Register it** in `renderer.tsx` — one line:

```tsx
import { RichTextField } from './rich-text';

const fieldRegistry = {
    // ... existing types ...
    'rich-text': RichTextField,
};
```

**3. Create the backend field class** in `app/ResourceDefinitions/Fields/`:

```php
class RichTextField extends Field
{
    protected string $type = 'rich-text';
}
```

That is all. The field now works everywhere — create forms, edit forms, with tabs. No other changes needed.

---

## FieldWrapper

`FieldWrapper` handles everything outside the input itself — the label, required star, helper text, and error message. All field components use it, so the UI is consistent.

```tsx
<FieldWrapper field={field} error={error}>
    {/* just your <Input> or custom control */}
</FieldWrapper>

// For inputs where the label belongs beside the control (toggles):
<FieldWrapper field={field} error={error} showLabel={false}>
    <div className="flex items-center gap-3">
        <Switch />
        <Label>{field.label}</Label>
    </div>
</FieldWrapper>
```

---

## Grid Spans

Fields can occupy 1, 2, or 3 columns of the 3-column grid by setting `->span()` on the backend field:

```php
TextField::make('title')->span(3),    // full width
TextField::make('first_name')->span(2),
TextField::make('last_name'),         // default: span 1
```
