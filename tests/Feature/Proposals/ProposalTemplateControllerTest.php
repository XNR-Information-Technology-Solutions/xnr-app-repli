<?php

use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\ProposalTemplate;
use App\Models\User;
use App\Models\Workspace;

function addTemplateMember(Workspace $workspace, WorkspaceRole $role = WorkspaceRole::Editor): User
{
    $user = User::factory()->create();
    $workspace->users()->attach($user, ['role' => $role->value]);

    return $user;
}

function templateSession(Workspace $workspace): array
{
    return [SelectWorkspaceController::SESSION_KEY => $workspace->id];
}

// --- store ---

test('guests cannot create templates', function () {
    $this->post(route('proposals.templates.store'))
        ->assertRedirect(route('login'));
});

test('editor can create a proposal template', function () {
    $workspace = Workspace::factory()->create();
    $user = addTemplateMember($workspace);
    $this->actingAs($user)
        ->withSession(templateSession($workspace))
        ->post(route('proposals.templates.store'), [
            'name' => 'Standard Proposal',
            'type' => 'proposal',
        ])
        ->assertRedirect();
    expect(ProposalTemplate::where('workspace_id', $workspace->id)->where('name', 'Standard Proposal')->exists())->toBeTrue();
});

test('viewer cannot create a template', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addTemplateMember($workspace, WorkspaceRole::Viewer);
    $this->actingAs($viewer)
        ->withSession(templateSession($workspace))
        ->post(route('proposals.templates.store'), ['name' => 'Viewer Template', 'type' => 'proposal'])
        ->assertForbidden();
});

test('name is required to create a template', function () {
    $workspace = Workspace::factory()->create();
    $user = addTemplateMember($workspace);
    $this->actingAs($user)
        ->withSession(templateSession($workspace))
        ->post(route('proposals.templates.store'), ['type' => 'proposal'])
        ->assertSessionHasErrors(['name']);
});

test('type must be proposal or contract', function () {
    $workspace = Workspace::factory()->create();
    $user = addTemplateMember($workspace);
    $this->actingAs($user)
        ->withSession(templateSession($workspace))
        ->post(route('proposals.templates.store'), ['name' => 'Bad Type', 'type' => 'invoice'])
        ->assertSessionHasErrors(['type']);
});

// --- update ---

test('editor can update a template', function () {
    $workspace = Workspace::factory()->create();
    $user = addTemplateMember($workspace);
    $template = ProposalTemplate::factory()->for($workspace)->create(['name' => 'Old Name', 'created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(templateSession($workspace))
        ->patch(route('proposals.templates.update', $template), [
            'name' => 'New Name',
            'type' => 'contract',
        ])
        ->assertRedirect();
    expect($template->fresh()->name)->toBe('New Name');
});

test('viewer cannot update a template', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addTemplateMember($workspace, WorkspaceRole::Viewer);
    $template = ProposalTemplate::factory()->for($workspace)->create(['created_by' => $viewer->id]);
    $this->actingAs($viewer)
        ->withSession(templateSession($workspace))
        ->patch(route('proposals.templates.update', $template), ['name' => 'Viewer Edit', 'type' => 'proposal'])
        ->assertForbidden();
});

// --- destroy ---

test('manager can delete a template', function () {
    $workspace = Workspace::factory()->create();
    $user = addTemplateMember($workspace, WorkspaceRole::Manager);
    $template = ProposalTemplate::factory()->for($workspace)->create(['created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(templateSession($workspace))
        ->delete(route('proposals.templates.destroy', $template))
        ->assertRedirect();
    expect(ProposalTemplate::find($template->id))->toBeNull();
});

test('viewer cannot delete a template', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addTemplateMember($workspace, WorkspaceRole::Viewer);
    $template = ProposalTemplate::factory()->for($workspace)->create(['created_by' => $viewer->id]);
    $this->actingAs($viewer)
        ->withSession(templateSession($workspace))
        ->delete(route('proposals.templates.destroy', $template))
        ->assertForbidden();
});
