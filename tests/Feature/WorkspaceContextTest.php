<?php

use App\Http\Controllers\SelectWorkspaceController;
use App\Models\User;
use App\Models\Workspace;

// RequireWorkspaceContext middleware

test('dev without a workspace in session is redirected to workspace picker', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $this->get(route('dashboard'))->assertRedirect(route('select-workspace.index'));
});

test('dev with a valid workspace in session can visit the dashboard', function () {
    $user = User::factory()->create();
    $workspace = Workspace::factory()->create();
    $user->workspaces()->attach($workspace);

    $this->actingAs($user)
        ->withSession([SelectWorkspaceController::SESSION_KEY => $workspace->id])
        ->get(route('dashboard'))
        ->assertOk();
});

test('dev with an invalid workspace in session is redirected to workspace picker', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->withSession([SelectWorkspaceController::SESSION_KEY => 99999])
        ->get(route('dashboard'))
        ->assertRedirect(route('select-workspace.index'));
});

test('superadmin bypasses workspace context middleware', function () {
    $user = User::factory()->superadmin()->create();

    $this->actingAs($user)
        ->get(route('dashboard'))
        ->assertOk();
});

// SelectWorkspaceController::index

test('guests are redirected from the workspace picker', function () {
    $this->get(route('select-workspace.index'))->assertRedirect(route('login'));
});

test('workspace picker shows available workspaces', function () {
    $user = User::factory()->create();
    $workspaces = Workspace::factory()->count(2)->create();
    $user->workspaces()->attach($workspaces);

    $this->actingAs($user)
        ->get(route('select-workspace.index'))
        ->assertOk();
});

test('workspace picker auto-selects when user has exactly one workspace', function () {
    $user = User::factory()->create();
    $workspace = Workspace::factory()->create();
    $user->workspaces()->attach($workspace);

    $this->actingAs($user)
        ->get(route('select-workspace.index'))
        ->assertRedirect(route('dashboard'));
});

// SelectWorkspaceController::store

test('store accepts a workspace the user belongs to', function () {
    $user = User::factory()->create();
    $workspace = Workspace::factory()->create();
    $user->workspaces()->attach($workspace);

    $this->actingAs($user)
        ->post(route('select-workspace.store'), ['workspace_id' => $workspace->id])
        ->assertRedirect(route('dashboard'));

    expect(session(SelectWorkspaceController::SESSION_KEY))->toBe($workspace->id);
});

test('store rejects a workspace the user does not belong to', function () {
    $user = User::factory()->create();
    $other = Workspace::factory()->create();

    $this->actingAs($user)
        ->post(route('select-workspace.store'), ['workspace_id' => $other->id])
        ->assertStatus(404);
});

test('store requires a workspace_id', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post(route('select-workspace.store'), [])
        ->assertSessionHasErrors('workspace_id');
});

// SelectWorkspaceController::destroy

test('destroy clears the session workspace and redirects to the picker', function () {
    $user = User::factory()->create();
    $workspace = Workspace::factory()->create();
    $user->workspaces()->attach($workspace);

    $this->actingAs($user)
        ->withSession([SelectWorkspaceController::SESSION_KEY => $workspace->id])
        ->delete(route('select-workspace.destroy'))
        ->assertRedirect(route('select-workspace.index'));

    expect(session(SelectWorkspaceController::SESSION_KEY))->toBeNull();
});
