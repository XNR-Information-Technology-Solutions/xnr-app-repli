<?php

use App\Enums\ActionItemStatus;
use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\ActionItem;
use App\Models\User;
use App\Models\Workspace;

function addActionMember(Workspace $workspace, WorkspaceRole $role = WorkspaceRole::Editor): User
{
    $user = User::factory()->create();
    $workspace->users()->attach($user, ['role' => $role->value]);

    return $user;
}

function actionSession(Workspace $workspace): array
{
    return [SelectWorkspaceController::SESSION_KEY => $workspace->id];
}

test('guests cannot create action items', function () {
    $this->post(route('meetings.action-items.store'))
        ->assertRedirect(route('login'));
});

test('editor can create an action item', function () {
    $workspace = Workspace::factory()->create();
    $user = addActionMember($workspace);
    $this->actingAs($user)
        ->withSession(actionSession($workspace))
        ->post(route('meetings.action-items.store'), ['title' => 'Follow up with client', 'status' => 'open'])
        ->assertRedirect();
    expect(ActionItem::where('workspace_id', $workspace->id)->where('title', 'Follow up with client')->exists())->toBeTrue();
});

test('viewer cannot create an action item', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addActionMember($workspace, WorkspaceRole::Viewer);
    $this->actingAs($viewer)
        ->withSession(actionSession($workspace))
        ->post(route('meetings.action-items.store'), ['title' => 'Sneaky item', 'status' => 'open'])
        ->assertForbidden();
});

test('title is required to create an action item', function () {
    $workspace = Workspace::factory()->create();
    $user = addActionMember($workspace);
    $this->actingAs($user)
        ->withSession(actionSession($workspace))
        ->post(route('meetings.action-items.store'), ['status' => 'open'])
        ->assertSessionHasErrors(['title']);
});

test('creating with status done sets completed_at', function () {
    $workspace = Workspace::factory()->create();
    $user = addActionMember($workspace);
    $this->actingAs($user)
        ->withSession(actionSession($workspace))
        ->post(route('meetings.action-items.store'), ['title' => 'Already done', 'status' => ActionItemStatus::Done->value])
        ->assertRedirect();
    $item = ActionItem::where('workspace_id', $workspace->id)->where('title', 'Already done')->first();
    expect($item)->not->toBeNull()->and($item->completed_at)->not->toBeNull();
});

test('editor can update an action item', function () {
    $workspace = Workspace::factory()->create();
    $user = addActionMember($workspace);
    $item = ActionItem::factory()->for($workspace)->create(['title' => 'Old task']);
    $this->actingAs($user)
        ->withSession(actionSession($workspace))
        ->patch(route('meetings.action-items.update', $item), ['title' => 'Updated task', 'status' => 'open'])
        ->assertRedirect();
    expect($item->fresh()->title)->toBe('Updated task');
});

test('setting status to done via update sets completed_at', function () {
    $workspace = Workspace::factory()->create();
    $user = addActionMember($workspace);
    $item = ActionItem::factory()->for($workspace)->open()->create();
    expect($item->completed_at)->toBeNull();
    $this->actingAs($user)
        ->withSession(actionSession($workspace))
        ->patch(route('meetings.action-items.update', $item), ['title' => $item->title, 'status' => ActionItemStatus::Done->value])
        ->assertRedirect();
    expect($item->fresh()->completed_at)->not->toBeNull();
});

test('viewer cannot update an action item', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addActionMember($workspace, WorkspaceRole::Viewer);
    $item = ActionItem::factory()->for($workspace)->create();
    $this->actingAs($viewer)
        ->withSession(actionSession($workspace))
        ->patch(route('meetings.action-items.update', $item), ['title' => 'Hacked', 'status' => 'open'])
        ->assertForbidden();
});

test('manager can delete an action item', function () {
    $workspace = Workspace::factory()->create();
    $manager = addActionMember($workspace, WorkspaceRole::Manager);
    $item = ActionItem::factory()->for($workspace)->create();
    $this->actingAs($manager)
        ->withSession(actionSession($workspace))
        ->delete(route('meetings.action-items.destroy', $item))
        ->assertRedirect();
    expect($item->fresh())->toBeNull();
});

test('editor cannot delete an action item', function () {
    $workspace = Workspace::factory()->create();
    $editor = addActionMember($workspace, WorkspaceRole::Editor);
    $item = ActionItem::factory()->for($workspace)->create();
    $this->actingAs($editor)
        ->withSession(actionSession($workspace))
        ->delete(route('meetings.action-items.destroy', $item))
        ->assertForbidden();
});

test('cannot delete an action item from a different workspace', function () {
    $workspace = Workspace::factory()->create();
    $otherWorkspace = Workspace::factory()->create();
    $manager = addActionMember($workspace, WorkspaceRole::Manager);
    $item = ActionItem::factory()->for($otherWorkspace)->create();
    $this->actingAs($manager)
        ->withSession(actionSession($workspace))
        ->delete(route('meetings.action-items.destroy', $item))
        ->assertForbidden();
});
