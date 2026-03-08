# Resource Definitions

A `ResourceDefinition` is the single source of truth for a resource. It defines the table columns, form fields, tabs, filters, and actions — all in PHP. The frontend reads this config and renders the UI dynamically. Nothing is hardcoded in the frontend.

---

## Creating a Resource Definition

```php
namespace App\ResourceDefinitions;

use App\ResourceDefinitions\Columns\Column;
use App\ResourceDefinitions\Fields\TextField;
use App\ResourceDefinitions\Fields\SelectField;
use App\ResourceDefinitions\Fields\ToggleField;

class PostDefinition extends ResourceDefinition
{
    public function singularLabel(): string { return 'Post'; }
    public function pluralLabel(): string   { return 'Posts'; }

    public function fields(): array
    {
        return [
            TextField::make('title')->required()->span(3),
            TextField::make('slug')->readonly()->onlyOnEdit(),
            SelectField::make('status')
                ->options([
                    ['value' => 'draft',     'label' => 'Draft'],
                    ['value' => 'published', 'label' => 'Published'],
                ])
                ->required(),
            ToggleField::make('featured'),
        ];
    }

    public function columns(): array
    {
        return [
            Column::make('title')->searchable()->sortable(),
            Column::make('status')->badge(['draft' => 'gray', 'published' => 'green']),
            Column::make('created_at')->date()->sortable(),
        ];
    }
}
```

---

## Registering a Resource

Register in `AppServiceProvider::boot()` using the `ResourceRegistrar` singleton:

```php
use App\Models\Post;
use App\ResourceDefinitions\PostDefinition;
use App\ResourceDefinitions\ResourceRegistrar;

public function boot(): void
{
    $this->app->make(ResourceRegistrar::class)
        ->register(PostDefinition::class, Post::class);
}
```

---

## Available Field Types

All field classes are in `app/ResourceDefinitions/Fields/`.

| Class | Types rendered | Key options |
|---|---|---|
| `TextField` | `text` | `label`, `placeholder`, `required`, `readonly` |
| `EmailField` | `email` | same as TextField |
| `PhoneField` | `tel` | same as TextField |
| `UrlField` | `url` | same as TextField |
| `TextareaField` | `textarea` | `helperText` |
| `SelectField` | `select`, `multiselect` | `options([['value','label']])` |
| `NumberField` | `number` | `min`, `max`, `step` |
| `CurrencyField` | `currency` | prefix `$` added automatically |
| `DateField` | `date`, `datetime` | chainable `.asDatetime()` |
| `ToggleField` | `toggle`, `checkbox` | `default(true)` |
| `HiddenField` | `hidden` | value passed silently |
| `RelationField` | `select` populated via relationship | `model`, `valueKey`, `labelKey` |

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
    ->tab('general')               // assign to a tab key
    ->span(2)                      // 1–3 column grid span (default 1)
    ->onlyOnCreate()               // hide on edit form
    ->onlyOnEdit()                 // hide on create form
    ->rules(['min:3', 'max:255']); // extra Laravel validation rules
```

---

## Available Column Options

```php
// Basic
Column::make('name')->label('Client Name')->sortable()->searchable();

// Types — use the shorthand methods, not ->type() directly
Column::make('status')->badge(['active' => 'green', 'inactive' => 'gray']);
Column::make('amount')->currency();          // prefix defaults to '$'
Column::make('created_at')->date();
Column::make('updated_at')->datetime();
Column::make('is_active')->boolean();        // Yes (green) or No (red)

// Visibility and layout
Column::make('notes')->hidden();             // excluded from table by default
Column::make('count')->alignCenter();
Column::make('total')->alignRight();
Column::make('avatar')->width('80px');

// Text decorators
Column::make('rate')->suffix('%');
Column::make('code')->prefix('#');
```

### Full Column API

| Method | Description |
|---|---|
| `Column::make(string $name)` | Create a column. Label is auto-derived from snake_case. |
| `->label(string)` | Override the auto-generated header label |
| `->sortable()` | Makes the column header clickable for server-side sort |
| `->searchable()` | Includes this column in the `LIKE` search query |
| `->hidden()` | Excluded from the table by default |
| `->alignCenter()` | Center-align cell content |
| `->alignRight()` | Right-align cell content |
| `->width(string)` | Set a CSS width on the column (e.g. `'120px'`) |
| `->badge(?array $colors)` | Colored pill. Map values to color names. Available: `green`, `gray`, `blue`, `red`, `yellow`, `purple`, `orange` |
| `->date(?string $format)` | Locale-formatted date |
| `->datetime(?string $format)` | Locale-formatted date + time |
| `->currency(?string $prefix = '$')` | Renders as currency, e.g. `$1,234.56` |
| `->boolean()` | Renders `Yes` (green) or `No` (red) |
| `->prefix(string)` | Prepend a string to the displayed value |
| `->suffix(string)` | Append a string to the displayed value |

---

## Tabs

Tabs split a form into sections. Fields are assigned to a tab with `->tab('key')`.

```php
public function tabs(): array
{
    return [
        Tab::make('general')->label('General'),
        Tab::make('seo')->label('SEO'),
        Tab::make('advanced')->label('Advanced'),
    ];
}

// Then on fields:
TextField::make('title')->tab('general'),
TextField::make('meta_title')->tab('seo'),
```

See [Tab Generator](./generators/tab-generator.md) for how tabs render on the frontend.

---

## Built-in Methods

These are called by the generic resource controller — you normally do not call them directly.

| Method | Returns | Used by |
|---|---|---|
| `toIndex()` | Column/filter/action config array | Index page |
| `toForm('create')` | Field config array (create) | Create page |
| `toForm('edit')` | Field config array (edit) | Edit page |
| `sidePanels()` | Side panel config array | Any page with panels |
| `validationRules()` | Laravel validation rules array | Controller store/update |
| `applyIndexQuery(Builder, Request)` | Builder with search/sort applied | Index controller |

---

## Side Panels

Side panels (slide-in sheets) are configured on the backend using `SidePanel` builders inside `sidePanels()` on your definition. They are then passed to `SidePanelGenerator` on the frontend.

```php
use App\ResourceDefinitions\SidePanel;

public function sidePanels(): array
{
    return [
        SidePanel::make('create')
            ->title('New Client')
            ->description('Fill in the details below to create a new client.'),

        SidePanel::make('delete')
            ->title('Delete Client')
            ->description('This action cannot be undone.')
            ->side('right')
            ->size('sm'),
    ];
}
```

The `sidePanels()` array is serialised and included in both `toForm()` and `toIndex()` output under the `sidePanels` key.

### SidePanel Options

| Method | Default | Description |
|---|---|---|
| `title(string)` | Auto-derived from key | Header title of the sheet |
| `description(string)` | `null` | Subtext below the title |
| `side(string)` | `right` | Edge the panel slides from: `left`, `right`, `top`, `bottom` |
| `size(string)` | `md` | Width: `sm` (384 px), `md` (448 px), `lg` (512 px) |

See [Side Panel Generator](./generators/side-panel-generator.md) for the frontend component.

---

## URL / Name Convention

The resource name is auto-derived from the class name:

| Class | `name()` result | Routes |
|---|---|---|
| `PostDefinition` | `post` | `/resource/post`, `resource.post.index` |
| `BlogPostDefinition` | `blog-post` | `/resource/blog-post` |
