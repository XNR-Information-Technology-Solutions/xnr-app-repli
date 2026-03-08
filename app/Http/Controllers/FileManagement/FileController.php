<?php

namespace App\Http\Controllers\FileManagement;

use App\Enums\Integration;
use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Workspace;
use App\Models\WorkspaceFile;
use App\Services\IntegrationDiskManager;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class FileController extends Controller
{
    public function __construct(private readonly IntegrationDiskManager $diskManager) {}

    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);
        $workspace ??= Workspace::findOrFail($workspaceId);

        $this->authorize('create', [WorkspaceFile::class, $workspace]);

        $data = $request->validate([
            'file' => ['required', 'file', 'max:102400'],
        ]);

        $uploadedFile = $request->file('file');
        $originalName = $uploadedFile->getClientOriginalName();
        $extension = $uploadedFile->getClientOriginalExtension();
        $storedName = Str::uuid().($extension ? '.'.$extension : '');
        $path = 'files/'.$workspaceId.'/'.$storedName;

        $disk = $this->resolveDisk($workspace);
        $disk->putFileAs('files/'.$workspaceId, $uploadedFile, $storedName);

        $diskName = $workspace->hasIntegration(Integration::CloudflareR2) ? 'r2' : 'local';

        WorkspaceFile::create([
            'workspace_id' => $workspaceId,
            'uploaded_by' => $request->user()->id,
            'name' => $storedName,
            'original_name' => $originalName,
            'disk' => $diskName,
            'path' => $path,
            'mime_type' => $uploadedFile->getMimeType(),
            'size' => $uploadedFile->getSize(),
        ]);

        return back()->with('success', 'File uploaded.');
    }

    public function update(Request $request, WorkspaceFile $workspaceFile): RedirectResponse
    {
        $this->authorize('update', $workspaceFile);

        $data = $request->validate([
            'original_name' => ['sometimes', 'string', 'max:255'],
            'is_shared' => ['sometimes', 'boolean'],
            'file' => ['sometimes', 'nullable', 'file', 'max:102400'],
        ]);

        if ($request->hasFile('file')) {
            $workspace = $workspaceFile->workspace;
            $disk = $this->resolveDisk($workspace);

            // Delete old file
            $disk->delete($workspaceFile->path);

            // Upload new file
            $uploadedFile = $request->file('file');
            $extension = $uploadedFile->getClientOriginalExtension();
            $storedName = Str::uuid().($extension ? '.'.$extension : '');
            $path = 'files/'.$workspace->id.'/'.$storedName;
            $disk->putFileAs('files/'.$workspace->id, $uploadedFile, $storedName);

            $workspaceFile->update([
                'name' => $storedName,
                'original_name' => $data['original_name'] ?? $uploadedFile->getClientOriginalName(),
                'path' => $path,
                'mime_type' => $uploadedFile->getMimeType(),
                'size' => $uploadedFile->getSize(),
                'is_shared' => $data['is_shared'] ?? $workspaceFile->is_shared,
            ]);
        } else {
            $workspaceFile->update(array_filter($data, fn ($v) => $v !== null));
        }

        return back()->with('success', 'File saved.');
    }

    public function destroy(WorkspaceFile $workspaceFile): RedirectResponse
    {
        $this->authorize('delete', $workspaceFile);

        $this->resolveDisk($workspaceFile->workspace)->delete($workspaceFile->path);
        $workspaceFile->delete();

        return back()->with('success', 'File deleted.');
    }

    public function download(WorkspaceFile $workspaceFile): Response
    {
        $this->authorize('download', $workspaceFile);

        $contents = $this->resolveDisk($workspaceFile->workspace)->get($workspaceFile->path);

        return response((string) $contents, 200, [
            'Content-Type' => $workspaceFile->mime_type ?? 'application/octet-stream',
            'Content-Disposition' => 'attachment; filename="'.$workspaceFile->original_name.'"',
        ]);
    }

    private function resolveDisk(Workspace $workspace): \Illuminate\Contracts\Filesystem\Filesystem
    {
        if ($workspace->hasIntegration(Integration::CloudflareR2)) {
            return $this->diskManager->disk($workspace, Integration::CloudflareR2);
        }

        return Storage::disk('local');
    }
}
