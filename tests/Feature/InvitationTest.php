<?php

use App\Enums\InvitationStatus;
use App\Enums\UserRole;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceInvitation;

test('guests cannot view their invitations', function () {
    $this->get(route('invitations.index'))->assertRedirect(route('login'));
});

test('dev can view their pending invitations', function () {
    $superadmin = User::factory()->superadmin()->create();
    $dev = User::factory()->create(['role' => UserRole::User]);
    $workspace = Workspace::factory()->create(['name' => 'Acme Corp']);

    WorkspaceInvitation::create([
        'workspace_id' => $workspace->id,
        'user_id' => $dev->id,
        'invited_by' => $superadmin->id,
        'status' => InvitationStatus::Pending->value,
    ]);

    $this->actingAs($dev)
        ->get(route('invitations.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('invitations/index')
            ->has('invitations', 1)
        );
});

test('dev can accept a pending invitation', function () {
    $superadmin = User::factory()->superadmin()->create();
    $dev = User::factory()->create(['role' => UserRole::User]);
    $workspace = Workspace::factory()->create();

    $invitation = WorkspaceInvitation::create([
        'workspace_id' => $workspace->id,
        'user_id' => $dev->id,
        'invited_by' => $superadmin->id,
        'status' => InvitationStatus::Pending->value,
    ]);

    $this->actingAs($dev)
        ->patch(route('invitations.accept', $invitation))
        ->assertRedirect();

    expect($invitation->fresh()->status)->toBe(InvitationStatus::Accepted);
    expect($workspace->users()->where('user_id', $dev->id)->exists())->toBeTrue();
});

test('dev can decline a pending invitation', function () {
    $superadmin = User::factory()->superadmin()->create();
    $dev = User::factory()->create(['role' => UserRole::User]);
    $workspace = Workspace::factory()->create();

    $invitation = WorkspaceInvitation::create([
        'workspace_id' => $workspace->id,
        'user_id' => $dev->id,
        'invited_by' => $superadmin->id,
        'status' => InvitationStatus::Pending->value,
    ]);

    $this->actingAs($dev)
        ->patch(route('invitations.decline', $invitation))
        ->assertRedirect();

    expect($invitation->fresh()->status)->toBe(InvitationStatus::Declined);
    expect($workspace->users()->where('user_id', $dev->id)->exists())->toBeFalse();
});

test('dev cannot accept another user\'s invitation', function () {
    $superadmin = User::factory()->superadmin()->create();
    $dev = User::factory()->create(['role' => UserRole::User]);
    $otherDev = User::factory()->create(['role' => UserRole::User]);
    $workspace = Workspace::factory()->create();

    $invitation = WorkspaceInvitation::create([
        'workspace_id' => $workspace->id,
        'user_id' => $otherDev->id,
        'invited_by' => $superadmin->id,
        'status' => InvitationStatus::Pending->value,
    ]);

    $this->actingAs($dev)
        ->patch(route('invitations.accept', $invitation))
        ->assertForbidden();
});

test('only pending invitations are shown on the invitations page', function () {
    $superadmin = User::factory()->superadmin()->create();
    $dev = User::factory()->create(['role' => UserRole::User]);

    $workspaceA = Workspace::factory()->create();
    $workspaceB = Workspace::factory()->create();

    WorkspaceInvitation::create(['workspace_id' => $workspaceA->id, 'user_id' => $dev->id, 'invited_by' => $superadmin->id, 'status' => InvitationStatus::Pending->value]);
    WorkspaceInvitation::create(['workspace_id' => $workspaceB->id, 'user_id' => $dev->id, 'invited_by' => $superadmin->id, 'status' => InvitationStatus::Declined->value]);

    $this->actingAs($dev)
        ->get(route('invitations.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('invitations', 1));
});
