<laravel-boost-guidelines>
=== foundation rules ===

# Laravel Boost Guidelines
# Always use Laravel Boost tools for backend inspection, debugging, and documentation. Whenever you need to inspect the application, run Artisan commands, debug, search documentation, or manage the database, use Laravel Boost tools. Do not use manual or alternative approaches unless Boost cannot cover the need.

The Laravel Boost guidelines are specifically curated by Laravel maintainers for this application. These guidelines should be followed closely to ensure the best experience when building Laravel applications.

## Foundational Context

This application is a Laravel application and its main Laravel ecosystems package & versions are below. You are an expert with them all. Ensure you abide by these specific packages & versions.

- php - 8.5.2
- inertiajs/inertia-laravel (INERTIA_LARAVEL) - v2
- laravel/fortify (FORTIFY) - v1
- laravel/framework (LARAVEL) - v12
- laravel/prompts (PROMPTS) - v0
- laravel/wayfinder (WAYFINDER) - v0
- laravel/boost (BOOST) - v2
- laravel/mcp (MCP) - v0
- laravel/pail (PAIL) - v1
- laravel/pint (PINT) - v1
- laravel/sail (SAIL) - v1
- pestphp/pest (PEST) - v4
- phpunit/phpunit (PHPUNIT) - v12

## Skills Activation

This project has domain-specific skills available. You MUST activate the relevant skill whenever you work in that domain—don't wait until you're stuck.

- `wayfinder-development` — Activates whenever referencing backend routes in frontend components. Use when importing from @/actions or @/routes, calling Laravel routes from TypeScript, or working with Wayfinder route functions.
- `pest-testing` — Tests applications using the Pest 4 PHP framework. Activates when writing tests, creating unit or feature tests, adding assertions, testing Livewire components, browser testing, debugging test failures, working with datasets or mocking; or when the user mentions test, spec, TDD, expects, assertion, coverage, or needs to verify functionality works.

## Conventions

- You must follow all existing code conventions used in this application. When creating or editing a file, check sibling files for the correct structure, approach, and naming.
- Use descriptive names for variables and methods. For example, `isRegisteredForDiscounts`, not `discount()`.
- Check for existing components to reuse before writing a new one.

## Verification Scripts

- Do not create verification scripts or tinker when tests cover that functionality and prove they work. Unit and feature tests are more important.

## Application Structure & Architecture

- Stick to existing directory structure; don't create new base folders without approval.
- Do not change the application's dependencies without approval.

## Generators

This application has a set of config-driven UI generators. **Always use them wherever they apply — never build equivalent UI from scratch.** Check whether a generator covers the need before writing any custom page structure.

| Generator | Import | Use for |
|---|---|---|
| `IndexGenerator` | `@/generators/index` | Any resource listing — table, search, filters, pagination, row navigation |
| `FormGenerator` | `@/generators/form` | Create and edit forms — fields, grid layout, tabs |
| `SidePanelGenerator` | `@/generators/side-panel` | Slide-in sheets — confirmations, quick edits, detail panels |
| `TabGenerator` | `@/generators/tab` | Tab bars inside forms, show pages, and tool pages |

Rules:

- If you are building or modifying an index page, use `IndexGenerator` driven by a `ResourceDefinition`.
- If you are building a create or edit form, use `FormGenerator` driven by a `ResourceDefinition`.
- If a sheet or drawer is needed, use `SidePanelGenerator` — do not build a custom dialog/sheet unless the generator cannot cover it.
- If a tabbed layout is needed, use `TabGenerator` — do not build a custom tab bar.
- All column definitions, field definitions, filters, and tabs live in PHP (`ResourceDefinition`). Do not hardcode these on the frontend.
- See `docs/generators/` for full examples and step-by-step setup instructions.

## Permissions

All tool pages — both dev-facing and portal-facing — must use `PermissionProvider` to control action buttons and interactions. **Never check `workspace_role` or `readOnly` directly inside a component. Never pass permission-related props down a component tree.**

| Export | Import | Use for |
|---|---|---|
| `PermissionProvider` | `@/components/permission-provider` | Wrap every tool page once at the top level |
| `CreateButton` | `@/components/permission-provider` | Any button that creates a new record |
| `DeleteIconButton` | `@/components/permission-provider` | Any trash/delete icon button |
| `usePermissionContext` | `@/components/permission-provider` | Non-button checks — cursor styles, table columns, form open guards |

Rules:

- Every tool page must be wrapped in `<PermissionProvider>` (dev) or `<PermissionProvider readOnly={readOnly}>` (portal).
- Use `CreateButton` instead of `{canCreate && <Button>}` — they are equivalent but `CreateButton` enforces the convention.
- Use `DeleteIconButton` instead of `{canDelete && <Button variant="ghost">}`.
- Use `usePermissionContext()` for non-button cases — never call `usePermissions()` directly from a page or component.
- Do not add a `readOnly`, `canCreate`, `canDelete`, or `canUpdate` prop to any sub-component. Let the context supply it.
- See `docs/permissions.md` for full reference and the permission matrix.

## Shared Tool Helpers

All tool pages share a common set of utilities located in `resources/js/lib/tool-helpers.tsx`. **Always import from there — never redeclare these locally in a tool page.**

| Export | Purpose |
|---|---|
| `colorClass(color)` | Maps a color name string to Tailwind badge class string |
| `formatDate(date)` | Formats a nullable ISO date string to a short human-readable date |
| `formatCurrency(amount, currency?)` | Formats a number or string as a currency value |
| `asPaginatedData(rows)` | Wraps a plain array into the `PaginatedData` shape expected by `Table` |
| `statusLabel(status, statuses)` | Looks up the human-readable label for a status value |
| `buildBadgeColors(statuses)` | Builds a `Record<label, colorClass>` map from a `StatusOption[]` array |
| `TableSkeleton` | Standard loading skeleton for deferred table tabs |
| `StatCard` | Stat card component used in overview tabs |
| `StatusOption` (type) | Shared `{ value, label, color }` type for status/priority option arrays |

Rules:

- When adding a new tool page, import all applicable helpers from `@/lib/tool-helpers` rather than writing new local copies.
- If you need a helper that does not exist yet, add it to `tool-helpers.tsx` and export it — do not put it inline in the page file.
- Do not copy `colorClass`, `formatDate`, `formatCurrency`, `asPaginatedData`, `TableSkeleton`, or `StatCard` into any tool page under any circumstance.

## Creating New Tools

When adding a new tool, every item in this checklist is required — not optional.

### Backend

1. Add a new case to `App\Enums\Tool` with `label()`, `description()`, `icon()`, and `availableTabs()` entries.
2. Create a controller in `app/Http/Controllers/ProjectManagement/` (or the appropriate domain folder) for dev routes.
3. Add a corresponding method to `App\Http\Controllers\Portal\PortalToolController` for the portal route. Derive `readOnly` from `$toolRecord->portal_role->isReadOnly()` — never hardcode `true`.
4. Register the dev route in `routes/web.php` under the tools middleware group.
5. Register the portal route in `routes/portal.php` under the `portal` middleware group.
6. Every controller method that mutates data must call `$this->authorize()` using a Policy. Add a Policy if one does not exist for the model, following the `before()` bypass pattern for Superadmin/Admin.
7. Run `php artisan route:cache` and `php artisan optimize` before testing.

### Frontend

1. Create the page in `resources/js/pages/tools/{tool-key}.tsx`.
2. Wrap the entire page output in `<PermissionProvider readOnly={readOnly}>` (portal) or `<PermissionProvider>` (dev). This is mandatory — see the Permissions section above.
3. Use `TabGenerator` for the tab bar — never build a custom one.
4. Use `SidePanelGenerator` for any create/edit sheets — never build a custom dialog.
5. Use `IndexGenerator` for any resource listings — never build a custom table.
6. Use `FormGenerator` for any create/edit forms — never build a custom form layout.
7. Use `CreateButton` for all create actions and `DeleteIconButton` for all delete actions. Use `usePermissionContext()` for any other permission-gated UI.
8. Never pass `readOnly`, `canCreate`, `canUpdate`, or `canDelete` as props to sub-components.
9. Run `npm run build` and confirm the build is clean before considering the tool done.

### Reference implementation

`resources/js/pages/tools/project-management.tsx` is the complete reference. When in doubt, follow its structure exactly — `PermissionProvider` wrap, `TabGenerator`, `SidePanelGenerator`, `CreateButton`, `DeleteIconButton`, `usePermissionContext`.

See `docs/tools.md`, `docs/permissions.md`, and `docs/client-portal.md` for full background.

## Frontend Bundling

- If the user doesn't see a frontend change reflected in the UI, it could mean they need to run `npm run build`, `npm run dev`, or `composer run dev`. Ask them.

## Documentation Files

- You must only create documentation files if explicitly requested by the user.

## Project Documentation

Before starting any task that falls into one of the domains below, you MUST read the corresponding documentation file first. Do not proceed with implementation until you have read it.

| Domain | Doc to read | Triggers |
|---|---|---|
| Generators (index, form, side panel, tab) | `docs/generators/` (README + the relevant generator doc) | Building or modifying any index page, form, sheet, or tab bar |
| Permissions & `PermissionProvider` | `docs/permissions.md` | Adding or changing any action button, permission check, or `readOnly` prop |
| Tool system | `docs/tools.md` | Creating or modifying a tool page or tool enum entry |
| Tool tabs | `docs/tool-tabs.md` | Adding or changing tabs on a tool page |
| Client portal | `docs/client-portal.md` | Touching portal controllers, portal routes, or `portal_role` |
| Routing & domain architecture | `docs/routing.md` | Adding routes, touching `routes/web.php`, `bootstrap/app.php`, Fortify config, or any cross-domain redirect |
| Workspace context & invitations | `docs/workspace-context.md` | Touching workspace selection, invitation flow, or `RequireWorkspaceContext` |
| Sidebar navigation | `docs/sidebar-navigation.md` | Modifying nav groups, `Navigation.php`, or sidebar rendering |
| Resource definitions | `docs/resource-definitions.md` | Creating or editing any `ResourceDefinition` class |
| Project management tool | `docs/project-management.md` | Modifying projects, tasks, comments, kanban, or Gantt features |
| Setup & environment | `docs/setup.md` | Changing env config, local dev setup, or domain configuration |

Reading the doc means using the `read_file` tool to load its full contents before writing any code. Do not skim — read the whole file. If the doc references a sub-file (e.g. `docs/generators/form-generator.md`), read that too.

## Code Quality & Issue Reporting

- Before finalising any implementation, scan the changed code for security, performance, permission, and logic issues.
- If any issue is found — even a minor one — you MUST notify the user before or after applying the fix. Never silently leave a problem in place.
- Categories to always check:
  - **Security**: hardcoded secrets or URLs, missing auth/authorization guards, unvalidated input, exposed internal routes, SQL injection risk, mass-assignment risk, XSS vectors.
  - **Performance**: N+1 queries, missing eager loading, unbounded loops, synchronous heavy work that should be queued, event listeners that fire on every frame or keystroke without debouncing.
  - **Permissions**: missing `$this->authorize()` / Policy checks on mutating controller actions, frontend permission checks that bypass server-side enforcement.
  - **Correctness**: stale comments left in code (e.g. `// ...existing code...`), duplicate DOM IDs, unused imports, dead code.
- When reporting an issue, state clearly: what the problem is, why it matters, and what was done to fix it (or what the user should do if it cannot be auto-fixed).

## Replies

- Be concise in your explanations - focus on what's important rather than explaining obvious details.
- Never use AI-specific terms or jargon (e.g. "leverage", "utilize", "streamline", "harness", "empower", "delve", "robust", "scalable", "cutting-edge", "seamless", "paradigm", "synergy", "ecosystem", "orchestrate"). Write in plain, direct language that any developer can understand.
- Do not include icons or emojis in any generated code, documentation, comments, commit messages, or responses.
- When writing descriptions, labels, tooltips, or any user-facing text, use clear and straightforward language. Avoid buzzwords and marketing-style phrasing.

=== boost rules ===

# Laravel Boost

- Laravel Boost is an MCP server that comes with powerful tools designed specifically for this application. Use them.

## Artisan

- Use the `list-artisan-commands` tool when you need to call an Artisan command to double-check the available parameters.

## URLs

- Whenever you share a project URL with the user, you should use the `get-absolute-url` tool to ensure you're using the correct scheme, domain/IP, and port.

## Tinker / Debugging

- You should use the `tinker` tool when you need to execute PHP to debug code or query Eloquent models directly.
- Use the `database-query` tool when you only need to read from the database.
- Use the `database-schema` tool to inspect table structure before writing migrations or models.

## Reading Browser Logs With the `browser-logs` Tool

- You can read browser logs, errors, and exceptions using the `browser-logs` tool from Boost.
- Only recent browser logs will be useful - ignore old logs.

## Searching Documentation (Critically Important)

- Boost comes with a powerful `search-docs` tool you should use before trying other approaches when working with Laravel or Laravel ecosystem packages. This tool automatically passes a list of installed packages and their versions to the remote Boost API, so it returns only version-specific documentation for the user's circumstance. You should pass an array of packages to filter on if you know you need docs for particular packages.
- Search the documentation before making code changes to ensure we are taking the correct approach.
- Use multiple, broad, simple, topic-based queries at once. For example: `['rate limiting', 'routing rate limiting', 'routing']`. The most relevant results will be returned first.
- Do not add package names to queries; package information is already shared. For example, use `test resource table`, not `filament 4 test resource table`.

### Available Search Syntax

1. Simple Word Searches with auto-stemming - query=authentication - finds 'authenticate' and 'auth'.
2. Multiple Words (AND Logic) - query=rate limit - finds knowledge containing both "rate" AND "limit".
3. Quoted Phrases (Exact Position) - query="infinite scroll" - words must be adjacent and in that order.
4. Mixed Queries - query=middleware "rate limit" - "middleware" AND exact phrase "rate limit".
5. Multiple Queries - queries=["authentication", "middleware"] - ANY of these terms.

=== php rules ===

# PHP

- Always use curly braces for control structures, even for single-line bodies.

## Constructors

- Use PHP 8 constructor property promotion in `__construct()`.
    - `public function __construct(public GitHub $github) { }`
- Do not allow empty `__construct()` methods with zero parameters unless the constructor is private.

## Type Declarations

- Always use explicit return type declarations for methods and functions.
- Use appropriate PHP type hints for method parameters.

<!-- Explicit Return Types and Method Params -->
```php
protected function isAccessible(User $user, ?string $path = null): bool
{
    ...
}
```

## Enums

- Typically, keys in an Enum should be TitleCase. For example: `FavoritePerson`, `BestLake`, `Monthly`.

## Comments

- Prefer PHPDoc blocks over inline comments. Never use comments within the code itself unless the logic is exceptionally complex.

## PHPDoc Blocks

- Add useful array shape type definitions when appropriate.

=== tests rules ===

# Test Enforcement

- Every change must be programmatically tested. Write a new test or update an existing test, then run the affected tests to make sure they pass.
- Run the minimum number of tests needed to ensure code quality and speed. Use `php artisan test --compact` with a specific filename or filter.

=== inertia-laravel/v2 rules ===

# Inertia

- Inertia creates fully client-side rendered SPAs without modern SPA complexity, leveraging existing server-side patterns.
- Components live in `resources/js/pages` (unless specified in `vite.config.js`). Use `Inertia::render()` for server-side routing instead of Blade views.
- ALWAYS use `search-docs` tool for version-specific Inertia documentation and updated code examples.

# Inertia v2

- Use all Inertia features from v1 and v2. Check the documentation before making changes to ensure the correct approach.
- New features: deferred props, infinite scrolling (merging props + `WhenVisible`), lazy loading on scroll, polling, prefetching.
- When using deferred props, add an empty state with a pulsing or animated skeleton.

=== laravel/core rules ===

# Do Things the Laravel Way

- Use `php artisan make:` commands to create new files (i.e. migrations, controllers, models, etc.). You can list available Artisan commands using the `list-artisan-commands` tool.
- If you're creating a generic PHP class, use `php artisan make:class`.
- Pass `--no-interaction` to all Artisan commands to ensure they work without user input. You should also pass the correct `--options` to ensure correct behavior.

## Database

- Always use proper Eloquent relationship methods with return type hints. Prefer relationship methods over raw queries or manual joins.
- Use Eloquent models and relationships before suggesting raw database queries.
- Avoid `DB::`; prefer `Model::query()`. Generate code that leverages Laravel's ORM capabilities rather than bypassing them.
- Generate code that prevents N+1 query problems by using eager loading.
- Use Laravel's query builder for very complex database operations.

### Model Creation

- When creating new models, create useful factories and seeders for them too. Ask the user if they need any other things, using `list-artisan-commands` to check the available options to `php artisan make:model`.

### APIs & Eloquent Resources

- For APIs, default to using Eloquent API Resources and API versioning unless existing API routes do not, then you should follow existing application convention.

## Controllers & Validation

- Always create Form Request classes for validation rather than inline validation in controllers. Include both validation rules and custom error messages.
- Check sibling Form Requests to see if the application uses array or string based validation rules.

## Authentication & Authorization

- Use Laravel's built-in authentication and authorization features (gates, policies, Sanctum, etc.).

## URL Generation

- When generating links to other pages, prefer named routes and the `route()` function.

## Slug-Based Route Binding

This application uses slugs instead of numeric IDs for every URL — no exceptions. This is a consistency rule, not a readability rule. Even models where a slug adds little human value (e.g. `User`) still get one. Follow these rules whenever creating or working with any model that appears in a URL.

### Models

- Add a `slug` `varchar(255)` column with a unique index to any model that appears in a URL.
- Override `getRouteKeyName()` to return `'slug'`.
- Auto-generate the slug in the `booted()` `creating` hook using `Str::slug()`. Include a counter loop to guarantee uniqueness (see `Workspace` model as the reference).

```php
public function getRouteKeyName(): string
{
    return 'slug';
}

protected static function booted(): void
{
    static::creating(function (self $model): void {
        $base = Str::slug($model->name);
        $slug = $base;
        $counter = 2;
        while (static::query()->where('slug', $slug)->exists()) {
            $slug = $base . '-' . $counter++;
        }
        $model->slug = $slug;
    });
}
```

### Index Generator — showUrl

When building an index controller that uses `showUrl` for row navigation:

- Include `slug` in the row data array.
- Use `:slug` as the placeholder in `showUrl`, not `:id`.
- Always use `IndexGenerator` for index pages — never build a custom table.

```php
->through(fn ($model) => [
    'id'   => $model->id,   // keep id for React keys
    'slug' => $model->slug, // required for showUrl navigation
    'name' => $model->name,
])

'showUrl' => urldecode(route('admin.things.show', ['thing' => ':slug'])),
```

The frontend URL resolver handles `:slug` automatically.

### Wayfinder Calls (Frontend)

Wayfinder generates typed bindings based on `getRouteKeyName()`. When the model uses `slug`, pass `model.slug` — never `model.id` — to all Wayfinder action calls.

```typescript
// Correct
router.get(show(workspace.slug).url);
router.delete(destroy({ workspace: workspace.slug }).url);

// Wrong — will produce 404
router.get(show(workspace.id).url);
```

If the model type is passed directly, Wayfinder also accepts `{ slug: string }` objects:

```typescript
show({ slug: workspace.slug })
```

## Queues

- Use queued jobs for time-consuming operations with the `ShouldQueue` interface.

## Configuration

- Use environment variables only in configuration files - never use the `env()` function directly outside of config files. Always use `config('app.name')`, not `env('APP_NAME')`.

## Testing

- When creating models for tests, use the factories for the models. Check if the factory has custom states that can be used before manually setting up the model.
- Faker: Use methods such as `$this->faker->word()` or `fake()->randomDigit()`. Follow existing conventions whether to use `$this->faker` or `fake()`.
- When creating tests, make use of `php artisan make:test [options] {name}` to create a feature test, and pass `--unit` to create a unit test. Most tests should be feature tests.

## Vite Error

- If you receive an "Illuminate\Foundation\ViteException: Unable to locate file in Vite manifest" error, you can run `npm run build` or ask the user to run `npm run dev` or `composer run dev`.

=== laravel/v12 rules ===

# Laravel 12

- CRITICAL: ALWAYS use `search-docs` tool for version-specific Laravel documentation and updated code examples.
- Since Laravel 11, Laravel has a new streamlined file structure which this project uses.

## Laravel 12 Structure

- In Laravel 12, middleware are no longer registered in `app/Http/Kernel.php`.
- Middleware are configured declaratively in `bootstrap/app.php` using `Application::configure()->withMiddleware()`.
- `bootstrap/app.php` is the file to register middleware, exceptions, and routing files.
- `bootstrap/providers.php` contains application specific service providers.
- The `app\Console\Kernel.php` file no longer exists; use `bootstrap/app.php` or `routes/console.php` for console configuration.
- Console commands in `app/Console/Commands/` are automatically available and do not require manual registration.

## Database

- When modifying a column, the migration must include all of the attributes that were previously defined on the column. Otherwise, they will be dropped and lost.
- Laravel 12 allows limiting eagerly loaded records natively, without external packages: `$query->latest()->limit(10);`.

### Models

- Casts can and likely should be set in a `casts()` method on a model rather than the `$casts` property. Follow existing conventions from other models.

=== wayfinder/core rules ===

# Laravel Wayfinder

Wayfinder generates TypeScript functions for Laravel routes. Import from `@/actions/` (controllers) or `@/routes/` (named routes).

- IMPORTANT: Activate `wayfinder-development` skill whenever referencing backend routes in frontend components.
- Invokable Controllers: `import StorePost from '@/actions/.../StorePostController'; StorePost()`.
- Parameter Binding: Detects route keys (`{post:slug}`) — `show({ slug: "my-post" })`. All models in this application use slug-based binding — always pass `model.slug`, never `model.id`.
- Query Merging: `show('my-slug', { mergeQuery: { page: 2, sort: null } })` merges with current URL, `null` removes params.
- Inertia: Use `.form()` with `<Form>` component or `form.submit(store())` with useForm.

=== pint/core rules ===

# Laravel Pint Code Formatter

- If you have modified any PHP files, you must run `vendor/bin/pint --dirty --format agent` before finalizing changes to ensure your code matches the project's expected style.
- Do not run `vendor/bin/pint --test --format agent`, simply run `vendor/bin/pint --format agent` to fix any formatting issues.

=== pest/core rules ===

## Pest

- This project uses Pest for testing. Create tests: `php artisan make:test --pest {name}`.
- Run tests: `php artisan test --compact` or filter: `php artisan test --compact --filter=testName`.
- Do NOT delete tests without approval.
- CRITICAL: ALWAYS use `search-docs` tool for version-specific Pest documentation and updated code examples.
- IMPORTANT: Activate `pest-testing` every time you're working with a Pest or testing-related task.

</laravel-boost-guidelines>
