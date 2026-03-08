<?php

use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\TimeEntry;
use App\Models\User;
use App\Models\Workspace;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function createMemberInWorkspace(Workspace $workspace, WorkspaceRole $role = WorkspaceRole::Editor): User
{
    $user = User::factory()->create();
    $workspace->users()->attach($user, ['role' => $role->value]);

    return $user;
}

function sessionFor(Workspace $workspace): array
{
    return [SelectWorkspaceController::SESSION_KEY => $workspace->id];
}

// ─── store ────────────────────────────────────────────────────────────────────

test('guests cannot create time entries', function () {
    $this->post(route('time-tracking.entries.store'))
        ->assertRedirect(route('login'));
});

test('workspace member can create a time entry', function () {
    $workspace = Workspace::factory()->create();
    $user = createMemberInWorkspace($workspace);

    $this->actingAs($user)
        ->withSession(sessionFor($workspace))
        ->post(route('time-tracking.entries.store'), [
            'description' => 'Working on something',
            'billable' => false,
            'started_at' => '2026-02-24T09:00:00',
            'ended_at' => '2026-02-24T10:30:00',
            'date' => '2026-02-24',
        ])
        ->assertRedirect();

    expect(TimeEntry::where('user_id', $user->id)->where('workspace_id', $workspace->id)->exists())->toBeTrue();
});

test('creating a running timer leaves ended_at and duration_seconds null', function () {
    $workspace = Workspace::factory()->create();
    $user = createMemberInWorkspace($workspace);

    $this->actingAs($user)
        ->withSession(sessionFor($workspace))
        ->post(route('time-tracking.entries.store'), [
            'billable' => false,
            'started_at' => '2026-02-24T09:00:00',
            'date' => '2026-02-24',
        ])
        ->assertRedirect();

    $entry = TimeEntry::where('user_id', $user->id)->first();

    expect($entry)->not->toBeNull()
        ->and($entry->ended_at)->toBeNull()
        ->and($entry->duration_seconds)->toBeNull();
});

test('creating an entry with start and end computes duration_seconds', function () {
    $workspace = Workspace::factory()->create();
    $user = createMemberInWorkspace($workspace);

    $this->actingAs($user)
        ->withSession(sessionFor($workspace))
        ->post(route('time-tracking.entries.store'), [
            'billable' => false,
            'started_at' => '2026-02-24T09:00:00',
            'ended_at' => '2026-02-24T10:30:00',
            'date' => '2026-02-24',
        ])
        ->assertRedirect();

    $entry = TimeEntry::where('user_id', $user->id)->first();

    expect($entry->duration_seconds)->toBe(5400); // 1.5 hours
});

// ─── update ───────────────────────────────────────────────────────────────────

test('workspace member can update their own entry', function () {
    $workspace = Workspace::factory()->create();
    $user = createMemberInWorkspace($workspace, WorkspaceRole::Viewer);
    $entry = TimeEntry::factory()->forWorkspace($workspace)->create(['user_id' => $user->id]);

    $this->actingAs($user)
        ->withSession(sessionFor($workspace))
        ->patch(route('time-tracking.entries.update', $entry), ['description' => 'Updated desc'])
        ->assertRedirect();

    expect($entry->fresh()->description)->toBe('Updated desc');
});

test('viewer cannot update another member\'s entry', function () {
    $workspace = Workspace::factory()->create();
    $owner = createMemberInWorkspace($workspace);
    $viewer = createMemberInWorkspace($workspace, WorkspaceRole::Viewer);
    $entry = TimeEntry::factory()->forWorkspace($workspace)->create(['user_id' => $owner->id]);

    $this->actingAs($viewer)
        ->withSession(sessionFor($workspace))
        ->patch(route('time-tracking.entries.update', $entry), ['description' => 'Hacked'])
        ->assertForbidden();
});

test('manager can update any member\'s entry', function () {
    $workspace = Workspace::factory()->create();
    $owner = createMemberInWorkspace($workspace, WorkspaceRole::Viewer);
    $manager = createMemberInWorkspace($workspace, WorkspaceRole::Manager);
    $entry = TimeEntry::factory()->forWorkspace($workspace)->create(['user_id' => $owner->id]);

    $this->actingAs($manager)
        ->withSession(sessionFor($workspace))
        ->patch(route('time-tracking.entries.update', $entry), ['description' => 'Manager edit'])
        ->assertRedirect();

    expect($entry->fresh()->description)->toBe('Manager edit');
});

test('stopping a timer recomputes duration_seconds', function () {
    $workspace = Workspace::factory()->create();
    $user = createMemberInWorkspace($workspace);
    $entry = TimeEntry::factory()->forWorkspace($workspace)->running()->create([
        'user_id' => $user->id,
        'started_at' => '2026-02-24T08:00:00',
        'date' => '2026-02-24',
    ]);

    $this->actingAs($user)
        ->withSession(sessionFor($workspace))
        ->patch(route('time-tracking.entries.update', $entry), [
            'ended_at' => '2026-02-24T09:00:00',
        ])
        ->assertRedirect();

    expect($entry->fresh()->duration_seconds)->toBe(3600);
    expect($entry->fresh()->ended_at)->not->toBeNull();
});

test('updating an entry with ended_at before started_at returns a validation error', function () {
    $workspace = Workspace::factory()->create();
    $user = createMemberInWorkspace($workspace);
    $entry = TimeEntry::factory()->forWorkspace($workspace)->running()->create([
        'user_id' => $user->id,
        'started_at' => '2026-02-24T06:05:00',
        'date' => '2026-02-24',
    ]);

    $this->actingAs($user)
        ->withSession(sessionFor($workspace))
        ->patch(route('time-tracking.entries.update', $entry), [
            'started_at' => '2026-02-24T06:05:00',
            'ended_at' => '2026-02-24T02:06:00',
        ])
        ->assertSessionHasErrors('ended_at');

    expect($entry->fresh()->duration_seconds)->toBeNull();
});

// ─── destroy ──────────────────────────────────────────────────────────────────

test('workspace member can delete their own entry', function () {
    $workspace = Workspace::factory()->create();
    $user = createMemberInWorkspace($workspace, WorkspaceRole::Viewer);
    $entry = TimeEntry::factory()->forWorkspace($workspace)->create(['user_id' => $user->id]);

    $this->actingAs($user)
        ->withSession(sessionFor($workspace))
        ->delete(route('time-tracking.entries.destroy', $entry))
        ->assertRedirect();

    expect(TimeEntry::find($entry->id))->toBeNull();
});

test('viewer cannot delete another member\'s entry', function () {
    $workspace = Workspace::factory()->create();
    $owner = createMemberInWorkspace($workspace);
    $viewer = createMemberInWorkspace($workspace, WorkspaceRole::Viewer);
    $entry = TimeEntry::factory()->forWorkspace($workspace)->create(['user_id' => $owner->id]);

    $this->actingAs($viewer)
        ->withSession(sessionFor($workspace))
        ->delete(route('time-tracking.entries.destroy', $entry))
        ->assertForbidden();
});

test('manager can delete any member\'s entry', function () {
    $workspace = Workspace::factory()->create();
    $owner = createMemberInWorkspace($workspace, WorkspaceRole::Viewer);
    $manager = createMemberInWorkspace($workspace, WorkspaceRole::Manager);
    $entry = TimeEntry::factory()->forWorkspace($workspace)->create(['user_id' => $owner->id]);

    $this->actingAs($manager)
        ->withSession(sessionFor($workspace))
        ->delete(route('time-tracking.entries.destroy', $entry))
        ->assertRedirect();

    expect(TimeEntry::find($entry->id))->toBeNull();
});

// ─── markInvoiced ─────────────────────────────────────────────────────────────

test('workspace member can mark entries as invoiced', function () {
    $workspace = Workspace::factory()->create();
    $user = createMemberInWorkspace($workspace);
    $entries = TimeEntry::factory()->forWorkspace($workspace)->billable()->count(3)->create([
        'user_id' => $user->id,
    ]);

    $this->actingAs($user)
        ->withSession(sessionFor($workspace))
        ->post(route('time-tracking.entries.mark-invoiced'), [
            'entry_ids' => $entries->pluck('id')->toArray(),
        ])
        ->assertRedirect();

    expect(TimeEntry::whereIn('id', $entries->pluck('id'))->where('invoiced', false)->count())->toBe(0);
});

test('mark invoiced only affects entries within the workspace', function () {
    $workspace = Workspace::factory()->create();
    $otherWorkspace = Workspace::factory()->create();
    $user = createMemberInWorkspace($workspace);
    $otherEntry = TimeEntry::factory()->forWorkspace($otherWorkspace)->billable()->create();

    $this->actingAs($user)
        ->withSession(sessionFor($workspace))
        ->post(route('time-tracking.entries.mark-invoiced'), [
            'entry_ids' => [$otherEntry->id],
        ])
        ->assertRedirect();

    // Entry from a different workspace should not be updated.
    expect($otherEntry->fresh()->invoiced)->toBeFalse();
});
