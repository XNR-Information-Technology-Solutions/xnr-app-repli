<?php

use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Meeting;
use App\Models\MeetingNote;
use App\Models\User;
use App\Models\Workspace;

function addNoteMember(Workspace $workspace, WorkspaceRole $role = WorkspaceRole::Editor): User
{
    $user = User::factory()->create();
    $workspace->users()->attach($user, ['role' => $role->value]);

    return $user;
}

function noteSession(Workspace $workspace): array
{
    return [SelectWorkspaceController::SESSION_KEY => $workspace->id];
}

test('guests cannot create notes', function () {
    $this->post(route('meetings.notes.store'))
        ->assertRedirect(route('login'));
});

test('editor can create a note without a meeting', function () {
    $workspace = Workspace::factory()->create();
    $user = addNoteMember($workspace);
    $this->actingAs($user)
        ->withSession(noteSession($workspace))
        ->post(route('meetings.notes.store'), ['title' => 'Stand-up notes', 'content' => 'Everyone is on track.'])
        ->assertRedirect();
    expect(MeetingNote::where('workspace_id', $workspace->id)->where('title', 'Stand-up notes')->exists())->toBeTrue();
});

test('editor can create a note linked to a meeting', function () {
    $workspace = Workspace::factory()->create();
    $user = addNoteMember($workspace);
    $meeting = Meeting::factory()->for($workspace)->create();
    $this->actingAs($user)
        ->withSession(noteSession($workspace))
        ->post(route('meetings.notes.store'), ['meeting_id' => $meeting->id, 'title' => 'Meeting recap', 'content' => 'Decided to ship.'])
        ->assertRedirect();
    $note = MeetingNote::where('workspace_id', $workspace->id)->where('title', 'Meeting recap')->first();
    expect($note)->not->toBeNull()->and($note->meeting_id)->toBe($meeting->id);
});

test('viewer cannot create a note', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addNoteMember($workspace, WorkspaceRole::Viewer);
    $this->actingAs($viewer)
        ->withSession(noteSession($workspace))
        ->post(route('meetings.notes.store'), ['title' => 'Sneaky note', 'content' => 'Hello.'])
        ->assertForbidden();
});

test('title and content are required to create a note', function () {
    $workspace = Workspace::factory()->create();
    $user = addNoteMember($workspace);
    $this->actingAs($user)
        ->withSession(noteSession($workspace))
        ->post(route('meetings.notes.store'), [])
        ->assertSessionHasErrors(['title', 'content']);
});

test('editor can update a note', function () {
    $workspace = Workspace::factory()->create();
    $user = addNoteMember($workspace);
    $note = MeetingNote::factory()->for($workspace)->create(['title' => 'Draft']);
    $this->actingAs($user)
        ->withSession(noteSession($workspace))
        ->patch(route('meetings.notes.update', $note), ['title' => 'Final notes', 'content' => 'Updated.'])
        ->assertRedirect();
    expect($note->fresh()->title)->toBe('Final notes');
});

test('viewer cannot update a note', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addNoteMember($workspace, WorkspaceRole::Viewer);
    $note = MeetingNote::factory()->for($workspace)->create();
    $this->actingAs($viewer)
        ->withSession(noteSession($workspace))
        ->patch(route('meetings.notes.update', $note), ['title' => 'Hacked', 'content' => 'No.'])
        ->assertForbidden();
});

test('manager can delete a note', function () {
    $workspace = Workspace::factory()->create();
    $manager = addNoteMember($workspace, WorkspaceRole::Manager);
    $note = MeetingNote::factory()->for($workspace)->create();
    $this->actingAs($manager)
        ->withSession(noteSession($workspace))
        ->delete(route('meetings.notes.destroy', $note))
        ->assertRedirect();
    expect($note->fresh())->toBeNull();
});

test('editor cannot delete a note', function () {
    $workspace = Workspace::factory()->create();
    $editor = addNoteMember($workspace, WorkspaceRole::Editor);
    $note = MeetingNote::factory()->for($workspace)->create();
    $this->actingAs($editor)
        ->withSession(noteSession($workspace))
        ->delete(route('meetings.notes.destroy', $note))
        ->assertForbidden();
});
