<?php

use App\Enums\InvitationStatus;
use App\Enums\Tool;
use App\Enums\UserRole;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceInvitation;

// ─── Access control ──────────────────────────────────────────────────────────

test('guests are redirected from the workspaces index', function () {
    $this->get(route('admin.workspaces.index'))->assertRedirect(route('login'));
});

test('non-superadmin users cannot access the workspaces index', function () {
    $user = User::factory()->create(['role' => UserRole::User]);
    $this->actingAs($user)->get(route('admin.workspaces.index'))->assertForbidden();
});

// ─── Index ────────────────────────────────────────────────────────────────────

test('superadmin can list workspaces', function () {
    $superadmin = User::factory()->superadmin()->create();
    Workspace::factory()->count(3)->create();

    $this->actingAs($superadmin)
        ->get(route('admin.workspaces.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/workspaces/index')
            ->has('resource')
            ->has('data.data', 3)
        );
});

// ─── Store ────────────────────────────────────────────────────────────────────

test('superadmin can create a workspace', function () {
    $superadmin = User::factory()->superadmin()->create();

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.store'), [
            'name' => 'Test Corp',
        ])
        ->assertRedirect(route('admin.workspaces.index'));

    expect(Workspace::where('name', 'Test Corp')->exists())->toBeTrue();
});

test('workspace creation requires a name', function () {
    $superadmin = User::factory()->superadmin()->create();

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.store'), ['name' => ''])
        ->assertSessionHasErrors('name');
});

test('a slug is auto-generated when creating a workspace', function () {
    $superadmin = User::factory()->superadmin()->create();

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.store'), ['name' => 'Acme Solutions']);

    expect(Workspace::where('slug', 'acme-solutions')->exists())->toBeTrue();
});

// ─── Show ─────────────────────────────────────────────────────────────────────

test('superadmin can view workspace detail', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();

    $this->actingAs($superadmin)
        ->get(route('admin.workspaces.show', $workspace))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/workspaces/show')
            ->has('workspace')
            ->has('devs')
            ->has('tools')
        );
});

// ─── Dev assignment ───────────────────────────────────────────────────────────

test('superadmin can assign a dev to a workspace', function () {
    $superadmin = User::factory()->superadmin()->create();
    $dev = User::factory()->create(['role' => UserRole::User]);
    $workspace = Workspace::factory()->create();

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.users.store', $workspace), ['user_id' => $dev->id, 'role' => 'viewer'])
        ->assertRedirect();

    expect($workspace->users()->where('user_id', $dev->id)->exists())->toBeTrue();
});

test('superadmin can unassign a dev from a workspace', function () {
    $superadmin = User::factory()->superadmin()->create();
    $dev = User::factory()->create(['role' => UserRole::User]);
    $workspace = Workspace::factory()->create();
    $workspace->users()->attach($dev->id);

    $this->actingAs($superadmin)
        ->delete(route('admin.workspaces.users.destroy', [$workspace, $dev]))
        ->assertRedirect();

    expect($workspace->users()->where('user_id', $dev->id)->exists())->toBeFalse();
});

test('assigning the same dev twice does not create a duplicate row', function () {
    $superadmin = User::factory()->superadmin()->create();
    $dev = User::factory()->create(['role' => UserRole::User]);
    $workspace = Workspace::factory()->create();
    $workspace->users()->attach($dev->id);

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.users.store', $workspace), ['user_id' => $dev->id]);

    expect($workspace->users()->where('user_id', $dev->id)->count())->toBe(1);
});

// ─── Tool management ────────────────────────────────────────────────────────

test('superadmin can enable a tool for a workspace', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.tools.store', $workspace), ['tool' => Tool::Meetings->value])
        ->assertRedirect();

    expect($workspace->hasTool(Tool::Meetings))->toBeTrue();
});

test('superadmin can disable a tool for a workspace', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();
    $workspace->enableTool(Tool::Meetings);

    $this->actingAs($superadmin)
        ->delete(route('admin.workspaces.tools.destroy', [$workspace, Tool::Meetings->value]))
        ->assertRedirect();

    expect($workspace->hasTool(Tool::Meetings))->toBeFalse();
});

test('enabling the same tool twice does not create a duplicate row', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();
    $workspace->enableTool(Tool::Meetings);

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.tools.store', $workspace), ['tool' => Tool::Meetings->value]);

    expect($workspace->workspaceTools()->count())->toBe(1);
});

test('enabling a tool with an invalid value is rejected', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.tools.store', $workspace), ['tool' => 'not_a_tool'])
        ->assertSessionHasErrors('tool');
});

// ─── Invitation management ────────────────────────────────────────────────────

test('superadmin can invite a dev to a workspace', function () {
    $superadmin = User::factory()->superadmin()->create();
    $dev = User::factory()->create(['role' => UserRole::User]);
    $workspace = Workspace::factory()->create();

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.invitations.store', $workspace), ['user_id' => $dev->id])
        ->assertRedirect();

    expect(
        WorkspaceInvitation::where('workspace_id', $workspace->id)
            ->where('user_id', $dev->id)
            ->where('status', InvitationStatus::Pending->value)
            ->exists()
    )->toBeTrue();
});

test('sending a duplicate invite does not create a second pending invitation', function () {
    $superadmin = User::factory()->superadmin()->create();
    $dev = User::factory()->create(['role' => UserRole::User]);
    $workspace = Workspace::factory()->create();

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.invitations.store', $workspace), ['user_id' => $dev->id]);

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.invitations.store', $workspace), ['user_id' => $dev->id]);

    expect($workspace->invitations()->where('user_id', $dev->id)->count())->toBe(1);
});

test('superadmin can cancel a pending invitation', function () {
    $superadmin = User::factory()->superadmin()->create();
    $dev = User::factory()->create(['role' => UserRole::User]);
    $workspace = Workspace::factory()->create();

    $invitation = WorkspaceInvitation::create([
        'workspace_id' => $workspace->id,
        'user_id' => $dev->id,
        'invited_by' => $superadmin->id,
        'status' => InvitationStatus::Pending->value,
    ]);

    $this->actingAs($superadmin)
        ->delete(route('admin.workspaces.invitations.destroy', [$workspace, $invitation]))
        ->assertRedirect();

    expect(WorkspaceInvitation::find($invitation->id))->toBeNull();
});

test('cannot invite a dev who is already a member', function () {
    $superadmin = User::factory()->superadmin()->create();
    $dev = User::factory()->create(['role' => UserRole::User]);
    $workspace = Workspace::factory()->create();
    $workspace->users()->attach($dev->id);

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.invitations.store', $workspace), ['user_id' => $dev->id])
        ->assertStatus(422);
});

// ─── Delete ───────────────────────────────────────────────────────────────────

test('superadmin can delete a workspace', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();

    $this->actingAs($superadmin)
        ->delete(route('admin.workspaces.destroy', $workspace))
        ->assertRedirect(route('admin.workspaces.index'));

    expect(Workspace::find($workspace->id))->toBeNull();
});

// ─── Portal management ───────────────────────────────────────────────────────

test('superadmin can generate a portal link and receives a flash', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.portal.generate', $workspace))
        ->assertRedirect()
        ->assertSessionHas('success', 'Portal link generated.');

    expect($workspace->fresh()->portal_token)->not->toBeNull();
});

it('always flashes when setting the expiry date even if the value repeats', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();

    $expiry = now()->addDay()->toIso8601String();

    // first patch
    $this->actingAs($superadmin)
        ->patch(route('admin.workspaces.portal.expiry', $workspace), ['expires_at' => $expiry])
        ->assertRedirect()
        ->assertSessionHas('success', 'Portal expiry updated.');

    // second patch with the same value should still produce a flash message
    $this->actingAs($superadmin)
        ->patch(route('admin.workspaces.portal.expiry', $workspace), ['expires_at' => $expiry])
        ->assertRedirect()
        ->assertSessionHas('success', 'Portal expiry updated.');
});

it('can clear the expiry and gets a flash message', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create(['portal_token_expires_at' => now()]);

    $this->actingAs($superadmin)
        ->patch(route('admin.workspaces.portal.expiry', $workspace), ['expires_at' => null])
        ->assertRedirect()
        ->assertSessionHas('success', 'Portal expiry updated.');

    expect($workspace->fresh()->portal_token_expires_at)->toBeNull();
});

it('can revoke a portal link and gets a flash', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create(['portal_token' => 'abc123']);

    $this->actingAs($superadmin)
        ->delete(route('admin.workspaces.portal.revoke', $workspace))
        ->assertRedirect()
        ->assertSessionHas('success', 'Portal access revoked.');

    expect($workspace->fresh()->portal_token)->toBeNull();
});
