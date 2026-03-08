<?php

use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceFile;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

function addFileMember(Workspace $workspace, WorkspaceRole $role = WorkspaceRole::Editor): User
{
    $user = User::factory()->create();
    $workspace->users()->attach($user, ['role' => $role->value]);

    return $user;
}

function fileSession(Workspace $workspace): array
{
    return [SelectWorkspaceController::SESSION_KEY => $workspace->id];
}

// ─── File store ───────────────────────────────────────────────────────────────

test('guests cannot upload files', function () {
    $this->post(route('file-management.files.store'))->assertRedirect(route('login'));
});

test('editor can upload a file', function () {
    Storage::fake('local');
    $workspace = Workspace::factory()->create();
    $user = addFileMember($workspace);
    $file = UploadedFile::fake()->create('report.pdf', 512, 'application/pdf');

    $this->actingAs($user)
        ->withSession(fileSession($workspace))
        ->post(route('file-management.files.store'), ['file' => $file])
        ->assertRedirect()
        ->assertSessionHas('success', 'File uploaded.');

    expect(WorkspaceFile::where('workspace_id', $workspace->id)->where('original_name', 'report.pdf')->exists())->toBeTrue();
});

test('viewer cannot upload a file', function () {
    Storage::fake('local');
    $workspace = Workspace::factory()->create();
    $user = addFileMember($workspace, WorkspaceRole::Viewer);
    $file = UploadedFile::fake()->create('doc.txt', 10, 'text/plain');

    $this->actingAs($user)
        ->withSession(fileSession($workspace))
        ->post(route('file-management.files.store'), ['file' => $file])
        ->assertForbidden();
});

test('file is required to upload', function () {
    $workspace = Workspace::factory()->create();
    $user = addFileMember($workspace);

    $this->actingAs($user)
        ->withSession(fileSession($workspace))
        ->post(route('file-management.files.store'), [])
        ->assertSessionHasErrors('file');
});

// ─── File update ──────────────────────────────────────────────────────────────

test('editor can toggle sharing on a file', function () {
    Storage::fake('local');
    $workspace = Workspace::factory()->create();
    $user = addFileMember($workspace);
    $workspaceFile = WorkspaceFile::factory()->create([
        'workspace_id' => $workspace->id,
        'uploaded_by' => $user->id,
        'is_shared' => false,
    ]);

    $this->actingAs($user)
        ->withSession(fileSession($workspace))
        ->patch(route('file-management.files.update', $workspaceFile), ['is_shared' => true])
        ->assertRedirect()
        ->assertSessionHas('success', 'File saved.');

    expect($workspaceFile->fresh()->is_shared)->toBeTrue();
});

// ─── File destroy ─────────────────────────────────────────────────────────────

test('manager can delete a file', function () {
    Storage::fake('local');
    $workspace = Workspace::factory()->create();
    $user = addFileMember($workspace, WorkspaceRole::Manager);
    $workspaceFile = WorkspaceFile::factory()->create([
        'workspace_id' => $workspace->id,
        'uploaded_by' => $user->id,
    ]);

    $this->actingAs($user)
        ->withSession(fileSession($workspace))
        ->delete(route('file-management.files.destroy', $workspaceFile))
        ->assertRedirect()
        ->assertSessionHas('success', 'File deleted.');

    expect(WorkspaceFile::find($workspaceFile->id))->toBeNull();
});

test('viewer cannot delete a file', function () {
    Storage::fake('local');
    $workspace = Workspace::factory()->create();
    $user = addFileMember($workspace, WorkspaceRole::Viewer);
    $workspaceFile = WorkspaceFile::factory()->create([
        'workspace_id' => $workspace->id,
        'uploaded_by' => $user->id,
    ]);

    $this->actingAs($user)
        ->withSession(fileSession($workspace))
        ->delete(route('file-management.files.destroy', $workspaceFile))
        ->assertForbidden();
});
