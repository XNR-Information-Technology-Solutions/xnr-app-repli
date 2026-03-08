# System Overview

XNR is an all-in-one workspace platform. It replaces the collection of disconnected third-party tools that teams typically stitch together (Notion for projects, Toggl for time, Google Drive for files, etc.) with a single system where all data is connected and isolated per workspace.

---

## Core Problem It Solves

Most teams today do something like this:

| Need | Tool they use |
|------|--------------|
| Project tracking | Notion, Jira, Asana |
| Time tracking | Toggl, Harvest |
| File sharing | Google Drive, Dropbox |
| Invoicing | QuickBooks, FreshBooks |
| Proposals | PandaDoc, Google Docs |

The problem: none of these talk to each other. A dev logs time in Toggl, but Toggl doesn't know the project name from Notion. An invoice is created in QuickBooks, but the line items have to be filled in manually from the Toggl report.

XNR solves this by keeping everything in one place, all connected, all scoped to the same workspace.

---

## Who Uses This System

There are three types of people:

### Superadmin / Admin
The platform operator. Manages everything from the admin panel.

- Creates client records
- Creates workspaces and assigns them to clients
- Invites devs into workspaces
- Enables and configures tools per workspace
- Manages portal access for clients

### Dev (User)
A developer or team member assigned to one or more workspaces.

- Accepts workspace invitations
- Selects an active workspace
- Uses the tools enabled for that workspace (Project Management, Time Tracking, etc.)
- All work is scoped to the selected workspace — they cannot see other workspaces they are not a member of

### Client (Passive — Phase 1)
A person or company that has hired devs to build something for them.

- Has a workspace created for them by the superadmin
- Does not log in as a regular user
- Accesses their workspace through a portal link (token-based)
- Can view projects, files, invoices, proposals — whatever tools the superadmin has granted portal access to
- Cannot create or edit anything unless the tool's portal role is set to `editor`

---

## Development Phases

### Phase 1 — Current

The entire system is admin-managed. Clients are created by the superadmin, workspaces are set up manually, devs are invited by the superadmin. The client is a passive viewer through the portal.

```
Superadmin creates Client
  → Superadmin creates Workspace for that Client
  → Superadmin enables Tools on the Workspace
  → Superadmin invites Devs to the Workspace
  → Devs accept invitation → select workspace → use tools
  → Client views progress through portal link
```

### Phase 2 — Planned

Clients will be able to sign up themselves. This becomes a true self-service SaaS.

```
Client signs up (gets a User account)
  → Client creates their own Workspace
  → Client invites their own Devs
  → Client uses the platform alongside their Devs
  → Portal becomes a full authenticated experience
```

The current data model (`Client → Workspace → Tools`) already supports Phase 2. The `Client` model will gain a `user_id` foreign key when Phase 2 begins — no breaking changes to existing structure.

---

## Data Model

```
Client
  └── Workspace (one workspace per client in Phase 1)
        ├── WorkspaceTool[] (tools enabled for this workspace)
        ├── User[] (devs assigned via workspace_user pivot)
        ├── WorkspaceInvitation[] (pending/accepted/declined)
        ├── WorkspaceFile[] (uploaded files, stored on local or r2 disk)
        ├── Project[]
        │     ├── Task[]
        │     │     └── TaskComment[]
        │     └── TimeEntry[]  (time logged against a project)
        └── TimeEntry[] (all time entries scoped to workspace)
```

### Key Relationships

| From | To | How |
|------|----|-----|
| `Client` | `Workspace` | `hasOne` — one client, one workspace (Phase 1) |
| `Workspace` | `Project` | `hasMany` |
| `Project` | `Task` | `hasMany` |
| `Task` | `TaskComment` | `hasMany` |
| `TimeEntry` | `Project` | `belongsTo` — log time against a project |
| `TimeEntry` | `User` | `belongsTo` — who logged the time |
| `Workspace` | `User` | `belongsToMany` via `workspace_user` pivot |
| `Workspace` | `WorkspaceFile` | `hasMany` — all files uploaded to this workspace |

### Cross-Tool Data Connections

This is the core value of the platform. Data created in one tool is immediately available in another, with no duplication.

| Data created in | Available in |
|----------------|--------------|
| Project (Project Management) | Time Tracking — select project when logging time |
| Project (Project Management) | Invoicing — invoice by project |
| Task (Project Management) | Time Tracking — log time against a specific task |
| Time Entry (Time Tracking) | Invoicing — billable hours flow to invoice line items |
| Time Entry (Time Tracking) | `invoiced` flag prevents double-billing |
| Client (Admin) | Invoicing — client name, contact pre-filled |

---

## Workspace Isolation

Every piece of data belongs to a workspace. A dev assigned to Workspace A cannot see anything from Workspace B, even if they are a member of both. Isolation is enforced at the query level via `workspace_id` scopes on all models.

```php
// Every data query is scoped to the active workspace from session
$workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

Project::query()->forWorkspace($workspaceId)->get();
TimeEntry::query()->forWorkspace($workspaceId)->get();
```

---

## Tool System

Tools are feature modules. Each workspace has a configurable set of enabled tools. Devs only see the tools enabled for their active workspace.

### Phase 1 Tools

| Tool | Key | Status | Who uses it |
|------|-----|--------|------------|
| Project Management | `project_management` | Built | Devs |
| Time Tracking | `time_tracking` | Built | Devs |
| Meetings | `meetings` | Placeholder | Devs + Client views notes/action items |
| File Management | `file_management` | Built | Devs + Client views |
| Invoicing | `invoicing` | Placeholder | Devs generate, Client views |
| Expenses | `expenses` | Built | Devs track, feeds into Invoicing |
| Proposals | `proposals` | Placeholder | Devs write, Client views |
| Communication | `communication` | Placeholder | Team and client messaging, announcements |

### Expense Categories

Expenses are grouped by category at the workspace level. The default categories include:

- Software & Tools (SaaS subscriptions, licences e.g. Figma, GitHub, AWS)
- Contractor / Freelancer
- Hardware & Equipment
- Travel & Transport
- Office & Supplies
- Miscellaneous

Categories are workspace-specific so each team can customise the list to match how they track costs.

### Deferred / Phase 2 Tools

| Tool | Key | Reason deferred |
|------|-----|----------------|
| CRM | `crm` | Replaced by Meetings in Phase 1. Will return in Phase 2 when clients sign up and a sales pipeline is needed |
| Analytics | `analytics` | Replaced by Expenses in Phase 1. Will return as a cross-tool reporting dashboard once more tools have real data |

### Tool Build Order (Phase 1)

```
1. project_management   done
2. time_tracking        done
3. file_management      done
4. expenses             done
5. meetings             placeholder exists — strong portal value, build next
6. invoicing            depends on time_tracking (billable hours)
7. proposals            depends on client record
8. communication        internal, lowest priority
```

---

## Portal Access

The client portal is a separate authenticated surface accessed via a token link, not a username/password login.

- The superadmin generates a portal token for a workspace
- The token has an optional expiry date
- The client visits `/portal/enter/{token}` which sets a portal session
- Subsequent portal requests are authenticated via the `portal` middleware
- Each enabled tool on the workspace has a `portal_role` setting: `editor` or `viewer`
- The portal renders the same tool pages but with `readOnly` derived from the portal role

```
/portal/enter/{token}   — sets portal session
/portal/dashboard       — client home
/portal/tools/{tool}    — tool page (read-only or limited edit based on portal_role)
/portal/leave           — clears portal session
```

---

## User Roles

| Role | Value | Description |
|------|-------|-------------|
| Superadmin | `superadmin` | Full platform access, manages all workspaces and users |
| Admin | `admin` | Planned — elevated user, manages their own workspace |
| User | `user` | Dev — workspace member, uses tools |

### Workspace Roles (per workspace membership)

| Role | Value | Description |
|------|-------|-------------|
| Manager | `manager` | Can manage workspace settings and members |
| Editor | `editor` | Can create and edit records |
| Viewer | `viewer` | Read-only access |

### Portal Roles (per tool per workspace)

| Role | Value | Description |
|------|-------|-------------|
| Editor | `editor` | Client can interact with the tool |
| Viewer | `viewer` | Client can only view |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Laravel 12, PHP 8.5 |
| Frontend | React 19, TypeScript, Tailwind CSS 4 |
| SPA bridge | Inertia.js v2 |
| Auth | Laravel Fortify (2FA supported) |
| Routing (typed) | Laravel Wayfinder |
| Database | MySQL 8 |
| Testing | Pest 4 |
| Build | Vite |

---

## Domain Architecture

The platform runs on two subdomains:

| Domain | Purpose |
|--------|---------|
| `xnr.test` | Marketing / landing page (public) |
| `app.xnr.test` | Application (authenticated devs + superadmin + portal) |

All authenticated routes, admin routes, tool routes, and portal routes live under `app.xnr.test`. See [routing.md](routing.md) for full details.
