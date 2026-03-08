# XNR

An all-in-one workspace platform for development teams and their clients. Replaces the disconnected collection of third-party tools (Notion, Toggl, Google Drive, FreshBooks, etc.) with a single system where all data is connected and isolated per workspace.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Laravel 12, PHP 8.5 |
| Frontend | React 19, TypeScript, Tailwind CSS 4 |
| SPA bridge | Inertia.js v2 |
| Auth | Laravel Fortify (2FA supported) |
| Typed routing | Laravel Wayfinder |
| Database | MySQL 8 |
| Testing | Pest 4 |
| Build | Vite |

---

## Requirements

- PHP 8.2+
- MySQL 8.0+
- Node.js 20+
- Composer 2+
- [Laravel Herd](https://herd.laravel.com) or Valet (for local domains)

---

## Getting Started

```bash
# 1. Install dependencies
composer install
npm install

# 2. Environment
cp .env.example .env
php artisan key:generate

# 3. Configure your .env database credentials, then:
php artisan migrate
php artisan db:seed

# 4. Build assets
npm run build

# 5. Generate typed route helpers (re-run after any route changes)
php artisan wayfinder:generate
```

### Default Accounts (after seeding)

| Role | Email | Password |
|---|---|---|
| Superadmin | `superadmin@xnr.test` | `password` |
| Dev | `dev@xnr.test` | `password` |

---

## Local Development

The app runs on two domains. Secure both with Herd or Valet:

```bash
herd secure xnr
herd secure app.xnr   # creates app.xnr.test
```

Set in `.env`:

```dotenv
APP_URL=https://xnr.test
APP_DOMAIN=xnr.test
APP_SUBDOMAIN=app.xnr.test
SESSION_DOMAIN=.xnr.test
SESSION_SECURE_COOKIE=true
```

| Domain | Purpose |
|---|---|
| `xnr.test` | Marketing / landing page (public) |
| `app.xnr.test` | Application (authenticated devs, admin, client portal) |

Start the dev server:

```bash
composer run dev
```

---

## Common Commands

```bash
# Run tests
php artisan test --compact

# PHP formatting
vendor/bin/pint

# TypeScript type check
npm run types

# Lint
npm run lint

# Clear all caches
php artisan optimize:clear

# Fresh database with seed data
php artisan migrate:fresh --seed
```

---

## Project Structure

```
app/
  Enums/              — Tool, Priority, ProjectStatus, TaskStatus, UserRole, WorkspaceRole, PortalRole
  Http/Controllers/
    Admin/            — Superadmin: clients, users, workspaces, tools, invitations
    ProjectManagement/— Projects, tasks, comments
    Portal/           — Client portal tool views
  Models/             — Client, Workspace, WorkspaceTool, Project, Task, User, TimeEntry, ...
  Policies/           — ProjectPolicy, TaskPolicy, TimeEntryPolicy
  ResourceDefinitions/— PHP-driven UI config (columns, fields, filters, tabs)
  Navigation.php      — Builds sidebar nav from enabled workspace tools

resources/js/
  generators/         — IndexGenerator, FormGenerator, TabGenerator, SidePanelGenerator
  pages/
    admin/            — Client, user, workspace management
    tools/            — One page per tool (project-management, time-tracking, meetings, ...)
    help/             — Knowledge base (always visible, no tool required)
  components/         — Shared UI components
  layouts/            — AppLayout, ToolLayout, portal layouts

routes/
  web.php             — Domain-split routing (xnr.test / app.xnr.test)
  admin.php           — Superadmin routes
  portal.php          — Client portal routes
  project-management.php — Project/task/comment API routes
  settings.php        — User profile and settings

docs/                 — Full documentation (see below)
```

---

## Tools

Each workspace has a configurable set of enabled tools. Devs only see the tools enabled for their active workspace.

| Tool | Key | Status |
|---|---|---|
| Project Management | `project_management` | Built |
| Time Tracking | `time_tracking` | Built |
| Meetings & Notes | `meetings` | Placeholder |
| File Management | `file_management` | Placeholder |
| Invoicing | `invoicing` | Placeholder |
| Expenses | `expenses` | Placeholder |
| Proposals | `proposals` | Placeholder |
| Communication | `communication` | Placeholder |

---

## Documentation

| Doc | Description |
|---|---|
| [docs/system-overview.md](docs/system-overview.md) | Full product vision, data model, phases, roles |
| [docs/setup.md](docs/setup.md) | Detailed setup and environment guide |
| [docs/tools.md](docs/tools.md) | Tool system architecture |
| [docs/tool-tabs.md](docs/tool-tabs.md) | Per-tool tab configuration |
| [docs/routing.md](docs/routing.md) | Domain architecture and route groups |
| [docs/permissions.md](docs/permissions.md) | PermissionProvider, roles, portal access |
| [docs/client-portal.md](docs/client-portal.md) | Client portal flow and security |
| [docs/workspace-context.md](docs/workspace-context.md) | Workspace selection and invitation flow |
| [docs/sidebar-navigation.md](docs/sidebar-navigation.md) | Nav groups and sidebar rendering |
| [docs/resource-definitions.md](docs/resource-definitions.md) | PHP-driven UI config API |
| [docs/generators/README.md](docs/generators/README.md) | Generators overview (Index, Form, SidePanel, Tab) |
| [docs/project-management.md](docs/project-management.md) | Projects, tasks, Kanban, Gantt |

---

## Roles

| Role | Access |
|---|---|
| Superadmin | Full platform — manages clients, workspaces, users, tools |
| Dev (User) | Workspace member — uses tools enabled for their active workspace |
| Client | Portal-only — views workspace data through a token link, no account required |
