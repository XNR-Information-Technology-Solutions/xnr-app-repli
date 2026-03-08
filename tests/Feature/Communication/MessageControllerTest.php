<?php

use App\Enums\MessageStatus;
use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Message;
use App\Models\User;
use App\Models\Workspace;

function addMessageMember(Workspace $workspace, WorkspaceRole $role = WorkspaceRole::Editor): User
{
    $user = User::factory()->create();
    $workspace->users()->attach($user, ['role' => $role->value]);

    return $user;
}

function messageSession(Workspace $workspace): array
{
    return [SelectWorkspaceController::SESSION_KEY => $workspace->id];
}

// --- store ---

test('guests cannot create messages', function () {
    $this->post(route('communication.messages.store'))
        ->assertRedirect(route('login'));
});

test('editor can create a message', function () {
    $workspace = Workspace::factory()->create();
    $user = addMessageMember($workspace);
    $this->actingAs($user)
        ->withSession(messageSession($workspace))
        ->post(route('communication.messages.store'), [
            'subject' => 'Hello Team',
            'status' => 'draft',
        ])
        ->assertRedirect();
    expect(Message::where('workspace_id', $workspace->id)->where('subject', 'Hello Team')->exists())->toBeTrue();
});

test('viewer cannot create a message', function () {
    $workspace = Workspace::factory()->create();
    $user = addMessageMember($workspace, WorkspaceRole::Viewer);
    $this->actingAs($user)
        ->withSession(messageSession($workspace))
        ->post(route('communication.messages.store'), ['subject' => 'Viewer Message'])
        ->assertForbidden();
});

test('subject is required to create a message', function () {
    $workspace = Workspace::factory()->create();
    $user = addMessageMember($workspace);
    $this->actingAs($user)
        ->withSession(messageSession($workspace))
        ->post(route('communication.messages.store'), ['body' => 'No subject'])
        ->assertSessionHasErrors(['subject']);
});

test('sent_at is set automatically when status is sent on store', function () {
    $workspace = Workspace::factory()->create();
    $user = addMessageMember($workspace);
    $this->actingAs($user)
        ->withSession(messageSession($workspace))
        ->post(route('communication.messages.store'), [
            'subject' => 'Instant Send',
            'status' => 'sent',
        ])
        ->assertRedirect();
    $message = Message::where('workspace_id', $workspace->id)->where('subject', 'Instant Send')->first();
    expect($message)->not->toBeNull();
    expect($message->sent_at)->not->toBeNull();
});

// --- update ---

test('editor can update a message', function () {
    $workspace = Workspace::factory()->create();
    $user = addMessageMember($workspace);
    $message = Message::factory()->for($workspace)->create(['subject' => 'Old Subject', 'created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(messageSession($workspace))
        ->patch(route('communication.messages.update', $message), [
            'subject' => 'Updated Subject',
        ])
        ->assertRedirect();
    expect($message->fresh()->subject)->toBe('Updated Subject');
});

test('viewer cannot update a message', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addMessageMember($workspace, WorkspaceRole::Viewer);
    $message = Message::factory()->for($workspace)->create(['created_by' => $viewer->id]);
    $this->actingAs($viewer)
        ->withSession(messageSession($workspace))
        ->patch(route('communication.messages.update', $message), ['subject' => 'Viewer Edit'])
        ->assertForbidden();
});

test('sent_at is set when transitioning to sent on update', function () {
    $workspace = Workspace::factory()->create();
    $user = addMessageMember($workspace);
    $message = Message::factory()->for($workspace)->create([
        'created_by' => $user->id,
        'status' => MessageStatus::Draft->value,
        'sent_at' => null,
    ]);
    $this->actingAs($user)
        ->withSession(messageSession($workspace))
        ->patch(route('communication.messages.update', $message), [
            'subject' => $message->subject,
            'status' => 'sent',
        ])
        ->assertRedirect();
    expect($message->fresh()->sent_at)->not->toBeNull();
});

// --- destroy ---

test('manager can delete a message', function () {
    $workspace = Workspace::factory()->create();
    $user = addMessageMember($workspace, WorkspaceRole::Manager);
    $message = Message::factory()->for($workspace)->create(['created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(messageSession($workspace))
        ->delete(route('communication.messages.destroy', $message))
        ->assertRedirect();
    expect(Message::find($message->id))->toBeNull();
});

test('viewer cannot delete a message', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addMessageMember($workspace, WorkspaceRole::Viewer);
    $message = Message::factory()->for($workspace)->create(['created_by' => $viewer->id]);
    $this->actingAs($viewer)
        ->withSession(messageSession($workspace))
        ->delete(route('communication.messages.destroy', $message))
        ->assertForbidden();
});
