---
name: wayfinder-development
description: "Activates whenever referencing backend routes in frontend components. Use when importing from @/actions or @/routes, calling Laravel routes from TypeScript, or working with Wayfinder route functions."
license: MIT
metadata:
  author: laravel
---

# Wayfinder Development

## When to Apply

Activate whenever referencing backend routes in frontend components:
- Importing from `@/actions/` or `@/routes/`
- Calling Laravel routes from TypeScript/JavaScript
- Creating links or navigation to backend endpoints

## Documentation

Use `search-docs` for detailed Wayfinder patterns and documentation.

## Quick Reference

### Generate Routes

Run after route changes if Vite plugin isn't installed:
```bash
php artisan wayfinder:generate --no-interaction
```
For form helpers, use `--with-form` flag:
```bash
php artisan wayfinder:generate --with-form --no-interaction
```

### Import Patterns

<!-- Controller Action Imports -->
```typescript
// Named imports for tree-shaking (preferred)...
import { show, store, update } from '@/actions/App/Http/Controllers/PostController'

// Named route imports...
import { show as postShow } from '@/routes/post'
```

### Common Methods

<!-- Wayfinder Methods -->
```typescript
// Get route object...
show(1) // { url: "/posts/1", method: "get" }

// Get URL string...
show.url(1) // "/posts/1"

// Specific HTTP methods...
show.get(1)
store.post()
update.patch(1)
destroy.delete(1)

// Form attributes for HTML forms...
store.form() // { action: "/posts", method: "post" }

// Query parameters...
show(1, { query: { page: 1 } }) // "/posts/1?page=1"
```

## Wayfinder + Inertia

Use Wayfinder with `useForm`:

<!-- Wayfinder useForm -->
```typescript
import { store } from "@/actions/App/Http/Controllers/ExampleController";

const form = useForm({ name: "My Big Post" });
form.submit(store());
```

## Verification

1. Run `php artisan wayfinder:generate` to regenerate routes if Vite plugin isn't installed
2. Check TypeScript imports resolve correctly
3. Verify route URLs match expected paths

## Slug-Based Route Binding

Models in this application use `slug` for route binding instead of numeric IDs. Wayfinder generates typed bindings accordingly — the parameter type will be `string | { slug: string }` rather than `number`.

Always pass `model.slug`, not `model.id`, to Wayfinder calls:

```typescript
// Correct
show(workspace.slug)
destroy({ workspace: workspace.slug, invitation: invitation.id })

// Wrong — produces 404
show(workspace.id)
```

If you pass the full model object, Wayfinder also accepts `{ slug: string }`:

```typescript
show({ slug: workspace.slug })
```

When a row in an index page needs to link to a show page, use `:slug` as the `showUrl` placeholder and include `slug` in the row data:

```php
// Controller
->through(fn ($model) => [
    'id'   => $model->id,
    'slug' => $model->slug,
])
'showUrl' => urldecode(route('admin.things.show', ['thing' => ':slug'])),
```

## Common Pitfalls

- Using default imports instead of named imports (breaks tree-shaking)
- Forgetting to regenerate after route changes
- Not using type-safe parameter objects for route model binding
- Passing `model.id` to Wayfinder when the model uses slug-based binding