<?php

use App\Enums\AnnouncementStatus;
use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Announcement;
use App\Models\User;
use App\Models\Workspace;

function addAnnouncementMember(Workspace $workspace, WorkspaceRole $role = WorkspaceRole::Editor): User
{
    $user = User::factory()->create();
    $workspace->users()->attach($user, ['role' => $role->value]);

    return $user;
}

function announcementSession(Workspace $workspace): array
{
    return [SelectWorkspaceController::SESSION_KEY => $workspace->id];
}

// --- store ---

test('guests cannot create announcements', function () {
    $this->post(route('communication.announcements.store'))
        ->assertRedirect(route('login'));
});

test('editor can create an announcement', function () {
    $workspace = Workspace::factory()->create();
    $user = addAnnouncementMember($workspace);
    $this->actingAs($user)
        ->withSession(announcementSession($workspace))
        ->post(route('communication.announcements.store'), [
            'title' => 'Company Update',
            'status' => 'draft',
        ])
        ->assertRedirect();
    expect(Announcement::where('workspace_id', $workspace->id)->where('title', 'Company Update')->exists())->toBeTrue();
});

test('viewer cannot create an announcement', function () {
    $workspace = Workspace::factory()->create();
    $user = addAnnouncementMember($workspace, WorkspaceRole::Viewer);
    $this->actingAs($user)
        ->withSession(announcementSession($workspace))
        ->post(route('communication.announcements.store'), ['title' => 'Viewer Announcement'])
        ->assertForbidden();
});

test('title is required to create an announcement', function () {
    $workspace = Workspace::factory()->create();
    $user = addAnnouncementMember($workspace);
    $this->actingAs($user)
        ->withSession(announcementSession($workspace))
        ->post(route('communication.announcements.store'), ['content' => 'No title'])
        ->assertSessionHasErrors(['title']);
});

test('published_at is set automatically when status is published on store', function () {
    $workspace = Workspace::factory()->create();
    $user = addAnnouncementMember($workspace);
    $this->actingAs($user)
        ->withSession(announcementSession($workspace))
        ->post(route('communication.announcements.store'), [
            'title' => 'Going Live',
            'status' => 'published',
        ])
        ->assertRedirect();
    $announcement = Announcement::where('workspace_id', $workspace->id)->where('title', 'Going Live')->first();
    expect($announcement)->not->toBeNull();
    expect($announcement->published_at)->not->toBeNull();
});

// --- update ---

test('editor can update an announcement', function () {
    $workspace = Workspace::factory()->create();
    $user = addAnnouncementMember($workspace);
    $announcement = Announcement::factory()->for($workspace)->create(['title' => 'Old Title', 'created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(announcementSession($workspace))
        ->patch(route('communication.announcements.update', $announcement), [
            'title' => 'Updated Title',
        ])
        ->assertRedirect();
    expect($announcement->fresh()->title)->toBe('Updated Title');
});

test('viewer cannot update an announcement', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addAnnouncementMember($workspace, WorkspaceRole::Viewer);
    $announcement = Announcement::factory()->for($workspace)->create(['created_by' => $viewer->id]);
    $this->actingAs($viewer)
        ->withSession(announcementSession($workspace))
        ->patch(route('communication.announcements.update', $announcement), ['title' => 'Viewer Edit'])
        ->assertForbidden();
});

test('published_at is set when transitioning to published on update', function () {
    $workspace = Workspace::factory()->create();
    $user = addAnnouncementMember($workspace);
    $announcement = Announcement::factory()->for($workspace)->create([
        'created_by' => $user->id,
        'status' => AnnouncementStatus::Draft->value,
        'published_at' => null,
    ]);
    $this->actingAs($user)
        ->withSession(announcementSession($workspace))
        ->patch(route('communication.announcements.update', $announcement), [
            'title' => $announcement->title,
            'status' => 'published',
        ])
        ->assertRedirect();
    expect($announcement->fresh()->published_at)->not->toBeNull();
});

// --- destroy ---

test('manager can delete an announcement', function () {
    $workspace = Workspace::factory()->create();
    $user = addAnnouncementMember($workspace, WorkspaceRole::Manager);
    $announcement = Announcement::factory()->for($workspace)->create(['created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(announcementSession($workspace))
        ->delete(route('communication.announcements.destroy', $announcement))
        ->assertRedirect();
    expect(Announcement::find($announcement->id))->toBeNull();
});

test('viewer cannot delete an announcement', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addAnnouncementMember($workspace, WorkspaceRole::Viewer);
    $announcement = Announcement::factory()->for($workspace)->create(['created_by' => $viewer->id]);
    $this->actingAs($viewer)
        ->withSession(announcementSession($workspace))
        ->delete(route('communication.announcements.destroy', $announcement))
        ->assertForbidden();
});
