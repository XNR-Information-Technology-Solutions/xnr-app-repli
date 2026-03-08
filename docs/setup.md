# XNR — Setup Guide

## Requirements

| Requirement | Version |
|---|---|
| PHP | 8.2+ |
| MySQL | 8.0+ |
| Node.js | 20+ |
| Composer | 2+ |

---

## 1. Clone & Install

```bash
git clone <repo-url> xnr
cd xnr

composer install
npm install
```

---

## 2. Environment

```bash
cp .env.example .env
php artisan key:generate
```

Open `.env` and set your database credentials:

```dotenv
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=xnr_db
DB_USERNAME=root
DB_PASSWORD=
```

---

## 3. Database

```bash
php artisan migrate
php artisan db:seed
```

This creates:

- All tables (users, sessions, cache, jobs, clients, workspaces, workspace_user, workspace_plugins, workspace_invitations, projects, tasks, task_comments)
- Two sample clients + their associated workspaces
- Two default accounts:

| Name | Email | Password | Role |
|---|---|---|---|
| Super Admin | `superadmin@xnr.test` | `password` | `superadmin` |
| Dev | `dev@xnr.test` | `password` | `user` |

> To reset to a clean state at any time: `php artisan migrate:fresh --seed`

---

## 4. Asset Build

**Development (with hot reload):**
```bash
composer run dev
# or separately:
npm run dev
```

**Production build:**
```bash
npm run build
```

---

## 5. Wayfinder (TypeScript route helpers)

Wayfinder generates TypeScript functions for every Laravel route. Run this after creating or changing routes:

```bash
php artisan wayfinder:generate
```

Output goes to `resources/js/actions/` and `resources/js/routes/`.

---

## 6. Local Domain (Laravel Herd / Valet)

The app expects `https://xnr.test`. If using Herd or Valet:

```bash
# Herd — secure the site
herd secure xnr

APP_URL=https://xnr.test
```

---

## 7. Code Quality

```bash
# PHP formatting
vendor/bin/pint

# TypeScript type check
npm run types

# Lint
npm run lint

# Tests
php artisan test --compact
```

---

## Project Structure

```
app/
  Enums/
    Plugin.php            — 8 plugin cases (key, label, description, icon, routeName, availableTabs)
    Priority.php          — Low, Medium, High, Critical (with color)
    ProjectStatus.php     — Draft, Active, OnHold, Completed, Cancelled (with color)
    TaskStatus.php        — Backlog, Todo, InProgress, InReview, Done, Cancelled (with color)
    InvitationStatus.php  — Pending, Accepted, Declined
    UserRole.php          — Superadmin, User
  Http/
    Controllers/
      Admin/              — superadmin-only controllers (clients, users, workspaces, plugins, invitations)
      ProjectManagement/  — ProjectController, TaskController, TaskCommentController
      SelectWorkspaceController.php  — workspace picker (index / store / destroy)
      PluginController.php           — serves all plugin pages with deferred props
    Middleware/
      RequireSuperadmin.php
      RequireWorkspaceContext.php  — redirects devs to picker if no workspace selected
  Models/
    Client.php          — client record; auto-creates a Workspace on creation
    Workspace.php       — workspace model with users, plugins, invitations relationships
    WorkspacePlugin.php — pivot (workspace_id + plugin enum, optional tabs JSON)
    WorkspaceInvitation.php — invitation model (status cast to InvitationStatus)
    Project.php         — project model (workspace_id, status/priority cast to enums)
    Task.php            — task model (project_id, status/priority cast to enums)
    TaskComment.php     — comment model (task_id, user_id)
    User.php            — role cast to UserRole, workspaces BelongsToMany
    Plugin.php          — legacy model (no longer in active use)
    UserPlugin.php      — legacy model (no longer in active use)
  Navigation.php        — builds dynamic sidebar nav groups for a workspace
  ResourceDefinitions/
    ResourceDefinition.php   — abstract base for backend-driven UI config
    Fields/             — field type classes
    Columns/            — Column builder
    Tab.php / Action.php / Filter.php

resources/js/
  generators/
    form/               — FormGenerator + all field components
    index/              — IndexGenerator + all column components
    tab/                — TabGenerator
    side-panel/         — SidePanelGenerator
  pages/
    admin/users/        — Superadmin user management
    admin/workspaces/   — Superadmin workspace management (Details / Relations / Plugins tabs)
    admin/clients/      — Superadmin client management
    plugins/
      project-management.tsx — Projects, Tasks, Kanban board, Gantt timeline
      crm.tsx            — placeholder
      (one file per plugin)
    select-workspace.tsx — Workspace picker page (dev login flow)
  types/
    auth.ts             — User, Auth, UserRole
    workspace.ts        — AdminWorkspace, WorkspaceDetail, WorkspaceDev, CurrentWorkspace, PendingInvitation
    client.ts           — ClientDetail
    plugin.ts           — PluginKey, PluginTab, PluginItem, AdminUser

routes/
  web.php               — dashboard, select-workspace, invitations, plugin page routes
  admin.php             — admin.* routes (superadmin only)
  project-management.php — project-management.* API routes (CRUD for projects/tasks/comments)
  settings.php
```

---

## Further Reading

- [Plugin System](./plugins.md)
- [Plugin Tabs](./plugin-tabs.md)
- [Project Management Plugin](./project-management.md)
- [Sidebar Navigation](./sidebar-navigation.md)
- [Workspace Context](./workspace-context.md)
- [Resource Definitions](./resource-definitions.md)
- [Generators Overview](./generators/README.md)
- [Form Generator](./generators/form-generator.md)
- [Index Generator](./generators/index-generator.md)
- [Tab Generator](./generators/tab-generator.md)
- [Side Panel Generator](./generators/side-panel-generator.md)
