# Project Management Plugin

The Project Management plugin gives each workspace a full project and task tracking system with a projects table, a kanban board, and a Gantt timeline.

---

## Architecture

```
App\Enums\Priority        — Low, Medium, High, Critical (with color)
App\Enums\ProjectStatus   — Draft, Active, OnHold, Completed, Cancelled (with color)
App\Enums\TaskStatus      — Backlog, Todo, InProgress, InReview, Done, Cancelled (with color)
App\Models\Project        — workspace_id, created_by, status/priority cast to enums
App\Models\Task           — project_id, assigned_to, status/priority cast to enums
App\Models\TaskComment    — task_id, user_id, body
PluginController          — serves the plugin page with four deferred Inertia props
ProjectManagement/*       — ProjectController, TaskController, TaskCommentController
routes/project-management.php — CRUD routes for projects, tasks, and comments
resources/js/pages/plugins/project-management.tsx — full frontend
```

---

## Enums

### `Priority`

| Case | Value | Color |
|---|---|---|
| `Low` | `low` | gray |
| `Medium` | `medium` | yellow |
| `High` | `high` | orange |
| `Critical` | `critical` | red |

### `ProjectStatus`

| Case | Value | Color |
|---|---|---|
| `Draft` | `draft` | gray |
| `Active` | `active` | blue |
| `OnHold` | `on_hold` | yellow |
| `Completed` | `completed` | green |
| `Cancelled` | `cancelled` | red |

### `TaskStatus`

| Case | Value | Color |
|---|---|---|
| `Backlog` | `backlog` | gray |
| `Todo` | `todo` | blue |
| `InProgress` | `in_progress` | yellow |
| `InReview` | `in_review` | purple |
| `Done` | `done` | green |
| `Cancelled` | `cancelled` | red |

All three enums implement `label()` and `color()` methods.

---

## Models

### `Project`

```
workspace_id   bigint FK
created_by     bigint FK → users.id
name           string
description    text (nullable)
status         string → cast to ProjectStatus
priority       string → cast to Priority
start_date     date (nullable)
due_date       date (nullable)
```

Relationships:
- `workspace()` — BelongsTo Workspace
- `creator()` — BelongsTo User (via `created_by`)
- `tasks()` — HasMany Task

Scopes:
- `scopeForWorkspace(int $workspaceId)` — filters to a specific workspace

### `Task`

```
project_id     bigint FK
assigned_to    bigint FK → users.id (nullable)
title          string
description    text (nullable)
status         string → cast to TaskStatus
priority       string → cast to Priority
due_date       date (nullable)
sort_order     integer (default 0)
```

Relationships:
- `project()` — BelongsTo Project
- `assignee()` — BelongsTo User (via `assigned_to`)
- `comments()` — HasMany TaskComment

Scopes:
- `scopeForWorkspace(int $workspaceId)` — joins through project to filter by workspace

### `TaskComment`

```
task_id   bigint FK
user_id   bigint FK
body      text
```

Relationships:
- `task()` — BelongsTo Task
- `author()` — BelongsTo User

---

## Routes

Defined in `routes/project-management.php`. All routes require `auth + verified + workspace` middleware.

### Projects

| Method | URL | Name | Description |
|---|---|---|---|
| POST | `/plugins/project-management/projects` | `project-management.projects.store` | Create a project |
| PATCH | `/plugins/project-management/projects/{project}` | `project-management.projects.update` | Update a project |
| DELETE | `/plugins/project-management/projects/{project}` | `project-management.projects.destroy` | Delete a project |

### Tasks

| Method | URL | Name | Description |
|---|---|---|---|
| POST | `/plugins/project-management/tasks` | `project-management.tasks.store` | Create a task |
| PATCH | `/plugins/project-management/tasks/{task}` | `project-management.tasks.update` | Update a task |
| DELETE | `/plugins/project-management/tasks/{task}` | `project-management.tasks.destroy` | Delete a task |
| POST | `/plugins/project-management/tasks/reorder` | `project-management.tasks.reorder` | Update sort order of tasks |

### Task Comments

| Method | URL | Name | Description |
|---|---|---|---|
| POST | `/plugins/project-management/tasks/{task}/comments` | `project-management.tasks.comments.store` | Add a comment |
| DELETE | `/plugins/project-management/tasks/{task}/comments/{comment}` | `project-management.tasks.comments.destroy` | Delete a comment |

---

## Plugin Page Inertia Props

`PluginController::projectManagement()` renders `plugins/project-management` with four **deferred** props, each loaded independently:

| Prop | Contents |
|---|---|
| `overview` | Total project/task counts, counts by status, recent projects |
| `projects` | All projects for the workspace with `tasks_count` and `done_tasks_count` |
| `tasks` | All tasks grouped by `TaskStatus`, with project name and assignee |
| `members` | Workspace members (id, name, email) for the task assignee dropdown |

Also always provided (not deferred):

| Prop | Contents |
|---|---|
| `tabs` | Currently configured tabs for this plugin (from workspace settings) |
| `project_statuses` | `[{ value, label, color }]` for all `ProjectStatus` cases |
| `task_statuses` | `[{ value, label, color }]` for all `TaskStatus` cases |
| `priorities` | `[{ value, label, color }]` for all `Priority` cases |

---

## Frontend — `project-management.tsx`

Located at `resources/js/pages/plugins/project-management.tsx`.

### Tabs

| Key | Content |
|---|---|
| `overview` | Stats cards + recent projects table |
| `projects` | Full projects table with progress bars; create/edit via `SidePanelGenerator` |
| `tasks` | Kanban board — one column per `TaskStatus`; drag to reorder within columns |
| `timeline` | Gantt chart — month ruler, color-coded bars by status, progress fill, today marker, hover tooltips |

### Color Infrastructure

```tsx
// Maps color name → Tailwind utility classes
colorClass(color: string): { bg, text, border }

// Renders a colored badge for any status/priority option
<StatusBadge value={p.status} options={project_statuses} />
```

### Forms

Both `ProjectForm` and `TaskForm` use `SidePanelGenerator` (right-side sheet). The correct form data is loaded on open by passing a `key` prop keyed to the editing record's id:

```tsx
<ProjectForm
    key={editing?.id ?? 'new'}
    editing={editing}
    ...
/>
```

### Gantt Chart

The `GanttChart` component (inside the Timeline tab):

- Computes a date range from all project `start_date` / `due_date` values, padded 2 weeks and snapped to month boundaries.
- Renders a month header ruler aligned to the bar area.
- Draws a red `today` indicator line.
- Colors each bar using the project's `ProjectStatus` color.
- Shows a progress fill overlay based on `done_tasks_count / tasks_count`.
- Displays a tooltip on hover with start → due dates and task progress.

---

## Adding a New Field to Projects

1. Create a migration to add the column to the `projects` table.
2. Add the column to `$fillable` in `App\Models\Project`.
3. Add it to the validation rules in both `ProjectController::store()` and `update()`.
4. Add the field to `ProjectForm` in `project-management.tsx`.
5. Include the column in the `projects` deferred prop inside `PluginController::projectManagement()`.
