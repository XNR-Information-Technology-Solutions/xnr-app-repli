<?php

use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Meeting;
use App\Models\User;
use App\Models\Workspace;

function addMeetingMember(Workspace $workspace, WorkspaceRole $role = WorkspaceRole::Editor): User
{
    $user = User::factory()->create();
    $workspace->users()->attach($user, ['role' => $role->value]);

    return $user;
}

function meetingSession(Workspace $workspace): array
{
    return [SelectWorkspaceController::SESSION_KEY => $workspace->id];
}

test('guests cannot create meetings', function () {
    $this->post(route('meetings.meetings.store'))
        ->assertRedirect(route('login'));
});

test('editor can create a meeting', function () {
    $workspace = Workspace::factory()->create();
    $user = addMeetingMember($workspace);
    $this->actingAs($user)
        ->withSession(meetingSession($workspace))
        ->post(route('meetings.meetings.store'), ['title' => 'Sprint Planning', 'scheduled_at' => '2026-06-01 10:00:00', 'duration_minutes' => 60])
        ->assertRedirect();
    expect(Meeting::where('workspace_id', $workspace->id)->where('title', 'Sprint Planning')->exists())->toBeTrue();
});

test('viewer cannot create a meeting', function () {
    $workspace = Workspace::factory()->create();
    $user = addMeetingMember($workspace, WorkspaceRole::Viewer);
    $this->actingAs($user)
        ->withSession(meetingSession($workspace))
        ->post(route('meetings.meetings.store'), ['title' => 'Secret meeting', 'scheduled_at' => '2026-06-01 10:00:00'])
        ->assertForbidden();
});

test('title is required to create a meeting', function () {
    $workspace = Workspace::factory()->create();
    $user = addMeetingMember($workspace);
    $this->actingAs($user)
        ->withSession(meetingSession($workspace))
        ->post(route('meetings.meetings.store'), ['scheduled_at' => '2026-06-01 10:00:00'])
        ->assertSessionHasErrors(['title']);
});

test('scheduled_at is required to create a meeting', function () {
    $workspace = Workspace::factory()->create();
    $user = addMeetingMember($workspace);
    $this->actingAs($user)
        ->withSession(meetingSession($workspace))
        ->post(route('meetings.meetings.store'), ['title' => 'No date meeting'])
        ->assertSessionHasErrors(['scheduled_at']);
});

test('editor can update a meeting', function () {
    $workspace = Workspace::factory()->create();
    $user = addMeetingMember($workspace);
    $meeting = Meeting::factory()->for($workspace)->create(['title' => 'Old title']);
    $this->actingAs($user)
        ->withSession(meetingSession($workspace))
        ->patch(route('meetings.meetings.update', $meeting), ['title' => 'New title', 'scheduled_at' => '2026-06-01 10:00:00'])
        ->assertRedirect();
    expect($meeting->fresh()->title)->toBe('New title');
});

test('viewer cannot update a meeting', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addMeetingMember($workspace, WorkspaceRole::Viewer);
    $meeting = Meeting::factory()->for($workspace)->create();
    $this->actingAs($viewer)
        ->withSession(meetingSession($workspace))
        ->patch(route('meetings.meetings.update', $meeting), ['title' => 'Hacked', 'scheduled_at' => '2026-06-01 10:00:00'])
        ->assertForbidden();
});

test('manager can delete a meeting', function () {
    $workspace = Workspace::factory()->create();
    $manager = addMeetingMember($workspace, WorkspaceRole::Manager);
    $meeting = Meeting::factory()->for($workspace)->create();
    $this->actingAs($manager)
        ->withSession(meetingSession($workspace))
        ->delete(route('meetings.meetings.destroy', $meeting))
        ->assertRedirect();
    expect($meeting->fresh())->toBeNull();
});

test('editor cannot delete a meeting', function () {
    $workspace = Workspace::factory()->create();
    $editor = addMeetingMember($workspace, WorkspaceRole::Editor);
    $meeting = Meeting::factory()->for($workspace)->create();
    $this->actingAs($editor)
        ->withSession(meetingSession($workspace))
        ->delete(route('meetings.meetings.destroy', $meeting))
        ->assertForbidden();
});

test('cannot delete a meeting from a different workspace', function () {
    $workspace = Workspace::factory()->create();
    $otherWorkspace = Workspace::factory()->create();
    $manager = addMeetingMember($workspace, WorkspaceRole::Manager);
    $meeting = Meeting::factory()->for($otherWorkspace)->create();
    $this->actingAs($manager)
        ->withSession(meetingSession($workspace))
        ->delete(route('meetings.meetings.destroy', $meeting))
        ->assertForbidden();
});
