# File Management Tool

The File Management tool gives each workspace a file upload, download, rename, and sharing system. Files are stored on disk (local or Cloudflare R2) using a UUID-based filename strategy that keeps the stored name stable and opaque while the user-visible display name is separately tracked.

---

## Architecture

```
App\Models\WorkspaceFile                      — workspace_id, uploaded_by, name (UUID), original_name, disk, path, mime_type, size, is_shared
App\Http\Controllers\FileManagement\FileController — store, update (rename + optional replace), destroy, download
App\Services\IntegrationDiskManager          — resolves the correct Filesystem disk (local or r2) per workspace
ToolController::fileManagement()             — serves the tool page with four deferred Inertia props
routes/file-management.php                   — CRUD + download routes
resources/js/pages/tools/file-management.tsx — full frontend (Overview, Files, Shared, Recent tabs)
```

---

## Model — `WorkspaceFile`

Located at `app/Models/WorkspaceFile.php`.

```
workspace_id   bigint FK → workspaces.id
uploaded_by    bigint FK → users.id
name           string — UUID stored filename on disk (e.g. `01885ac2-xxx.png`)
original_name  string — user-visible display name
disk           string — `local` or `r2`
path           string — full path on disk (e.g. `files/{workspace_id}/{uuid}.png`)
mime_type      string (nullable)
size           integer — file size in bytes
is_shared      boolean — default false; controls visibility on Shared tab
```

### Relationships

- `workspace()` — BelongsTo Workspace
- `uploader()` — BelongsTo User (via `uploaded_by`)

### Scopes

- `scopeForWorkspace(int $workspaceId)` — filters all queries to a specific workspace

### Helpers

```php
$file->formattedSize(); // human-readable size: "1.24 MB"
```

---

## Disk Strategy

Files are stored using UUID-based names to prevent collisions and keep the storage path opaque. The `original_name` field holds what the user sees; the `name` field is what lives on disk.

```
Stored path: files/{workspace_id}/{uuid}.{ext}
Display name: whatever the user uploaded or renamed to
```

### Disk Resolution

`FileController` calls `$this->resolveDisk($workspace)` which checks whether the workspace has a Cloudflare R2 integration enabled. If yes, it uses `IntegrationDiskManager` to return an R2 disk instance. If no, it falls back to `Storage::disk('local')`.

```php
private function resolveDisk(Workspace $workspace): Filesystem
{
    if ($workspace->hasIntegration(Integration::CloudflareR2)) {
        return $this->diskManager->disk($workspace, Integration::CloudflareR2);
    }
    return Storage::disk('local');
}
```

---

## Routes

Defined in `routes/file-management.php`. All routes require `auth + verified + workspace` middleware.

| Method | URL | Name | Description |
|---|---|---|---|
| POST | `/tools/file-management/files` | `file-management.files.store` | Upload a new file |
| PATCH | `/tools/file-management/files/{workspaceFile}` | `file-management.files.update` | Rename and/or replace a file |
| DELETE | `/tools/file-management/files/{workspaceFile}` | `file-management.files.destroy` | Delete a file (removes from disk too) |
| GET | `/tools/file-management/files/{workspaceFile}/download` | `file-management.files.download` | Download a file |

---

## `FileController`

Located at `app/Http/Controllers/FileManagement/FileController.php`.

### `store(Request $request)`

- Validates `file` (required, `max:102400` — 100 MB)
- Generates a UUID stored name, uploads to `files/{workspaceId}/{uuid}.ext`
- Creates a `WorkspaceFile` record with both `original_name` (from the upload) and `name` (UUID)
- Requires `create` ability via `WorkspaceFilePolicy`

### `update(Request $request, WorkspaceFile $workspaceFile)`

Accepts three optional fields:

| Field | Type | Description |
|---|---|---|
| `original_name` | string | Rename the display name |
| `is_shared` | boolean | Toggle sharing |
| `file` | file | Replace the actual file on disk |

When `file` is provided:
1. Deletes the old file from disk using `disk->delete($workspaceFile->path)`
2. Uploads the new file with a fresh UUID stored name
3. Updates `name`, `path`, `mime_type`, `size`, and `original_name` (from upload if not explicitly provided)

When no `file` is provided:
- Uses `array_filter` to update only the fields actually sent (`original_name`, `is_shared`)

Requires `update` ability via `WorkspaceFilePolicy`.

### `destroy(WorkspaceFile $workspaceFile)`

- Deletes the file from disk first, then deletes the model record
- Requires `delete` ability via `WorkspaceFilePolicy`

### `download(WorkspaceFile $workspaceFile)`

- Reads file contents from disk and streams as a download with the `original_name` as the filename
- Sets `Content-Disposition: attachment`
- Requires `download` ability via `WorkspaceFilePolicy`

---

## `ToolController::fileManagement()`

Serves the tool page at `tools/file-management` with four **deferred** Inertia props:

| Prop | Contents |
|---|---|
| `overview` | Total file count, total size (bytes), shared count, 5 most recent files |
| `files_list` | All workspace files (id, original_name, name, mime_type, size, size_bytes, is_shared, uploader, created_at) |
| `shared_list` | All files where `is_shared = true` |
| `recent_list` | Last 20 files by `created_at` |

Also always provided (not deferred):

| Prop | Contents |
|---|---|
| `tabs` | Currently configured tabs for this tool (from workspace settings) |

**Admin guard:** `abort_if(!$workspaceId, 403)` — prevents a crash when an admin (who bypasses workspace middleware) loads the page without a workspace session.

---

## Frontend — `file-management.tsx`

Located at `resources/js/pages/tools/file-management.tsx`.

### Tabs

| Key | Content |
|---|---|
| `overview` | Stats cards (total files, storage used, shared count) + Recent Files table |
| `files` | All files table; upload, edit (rename + optional replace), delete, inline sharing toggle |
| `shared` | Shared-only files table; download, unshare |
| `recent` | Last 20 files; download only |

### MIME Icon Helper

```tsx
function mimeIcon(mime: string | null): JSX.Element
```

Returns a Lucide icon based on MIME type. No color classes — icons inherit current text color.

| MIME pattern | Icon |
|---|---|
| `image/*` | `FileImage` |
| `video/*` | `FileVideo` |
| `audio/*` | `FileAudio` |
| `*/pdf` | `FileText` |
| zip/tar/gzip | `Archive` |
| spreadsheet/word | `FileText` |
| (anything else) | `File` |

### Shared / Private Badge

```tsx
<Badge className={`${colorClass('green')} text-xs`}>Shared</Badge>
<Badge className={`${colorClass('gray')} text-xs`}>Private</Badge>
```

Uses the `colorClass()` helper from `lib/tool-helpers.tsx` — includes dark mode support automatically.

Clicking the badge toggles `is_shared` via `PATCH /files/{id}` if the user has `canUpdate` permission.

### `UploadForm` Component

A `SidePanelGenerator` (size `md`) with a single file input. Submits `POST` to `FileController.store().url` using `useForm` with `forceFormData: true`. Resets and closes on success.

### `FileEditForm` Component

A `SidePanelGenerator` (size `md`) for editing an existing file.

**Fields:**

| Field | Type | Description |
|---|---|---|
| Display Name | Text input | Edits `original_name` |
| Current File | Read-only card | Shows MIME icon, current display name, size |
| Replace File | File input (optional) | Replaces the physical file on disk |

Submits `PATCH` to `FileController.update(file.id).url` using `useForm` with `forceFormData: true`.

A `useEffect` keyed to `file?.id` resets the form (including the file input ref) whenever a different file is selected for editing.

### Actions per Tab

| Tab | Download | Edit | Delete |
|---|---|---|---|
| Files | ✓ (Download icon) | ✓ requires `canUpdate` | ✓ requires `canDelete` |
| Shared | ✓ | — | ✓ requires `canUpdate` (unshares, does not delete) |
| Recent | ✓ | — | — |

Actions are powered by `ActionsColumn` in `resources/js/generators/index/columns/actions.tsx`, which supports `_onDownload`, `_onEdit`, and `_onDelete` row props.

---

## Permissions

File Management uses `WorkspaceFilePolicy`. The `before()` hook bypasses all checks for Superadmin and Admin roles.

| Ability | Manager | Editor | Viewer |
|---|---|---|---|
| `create` (upload) | ✓ | ✓ | — |
| `update` (rename, share, replace) | ✓ | ✓ | — |
| `delete` | ✓ | — | — |
| `download` | ✓ | ✓ | ✓ |

---

## Adding a New Field to Files

1. Create a migration to add the column to the `workspace_files` table.
2. Add the column to `$fillable` in `App\Models\WorkspaceFile`.
3. Add it to the validation rules in `FileController::store()` and/or `update()`.
4. Include the column in the relevant deferred props in `ToolController::fileManagement()`.
5. Add the field to `FileEditForm` or `UploadForm` in `file-management.tsx` as appropriate.

---

## Cloudflare R2 Integration

When a workspace has the `cloudflare_r2` integration enabled, all files for that workspace are stored in R2 instead of local disk. The `disk` column on `workspace_files` records which storage backend was used (`local` or `r2`), so files can always be retrieved from the correct location.

The `IntegrationDiskManager` service handles credentials and disk instantiation. Switching a workspace to R2 after files have already been stored locally will leave existing files on the local disk — they need to be migrated manually.

See `app/Services/IntegrationDiskManager.php` and `config/integrations.php` for R2 configuration.
