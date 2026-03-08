<?php

use App\Enums\ProposalStatus;
use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Proposal;
use App\Models\User;
use App\Models\Workspace;

function addProposalMember(Workspace $workspace, WorkspaceRole $role = WorkspaceRole::Editor): User
{
    $user = User::factory()->create();
    $workspace->users()->attach($user, ['role' => $role->value]);

    return $user;
}

function proposalSession(Workspace $workspace): array
{
    return [SelectWorkspaceController::SESSION_KEY => $workspace->id];
}

// --- store ---

test('guests cannot create proposals', function () {
    $this->post(route('proposals.proposals.store'))
        ->assertRedirect(route('login'));
});

test('editor can create a proposal', function () {
    $workspace = Workspace::factory()->create();
    $user = addProposalMember($workspace);
    $this->actingAs($user)
        ->withSession(proposalSession($workspace))
        ->post(route('proposals.proposals.store'), [
            'title' => 'New Service Proposal',
            'value' => '5000.00',
        ])
        ->assertRedirect();
    expect(Proposal::where('workspace_id', $workspace->id)->where('title', 'New Service Proposal')->exists())->toBeTrue();
});

test('viewer cannot create a proposal', function () {
    $workspace = Workspace::factory()->create();
    $user = addProposalMember($workspace, WorkspaceRole::Viewer);
    $this->actingAs($user)
        ->withSession(proposalSession($workspace))
        ->post(route('proposals.proposals.store'), ['title' => 'Viewer Proposal'])
        ->assertForbidden();
});

test('title is required to create a proposal', function () {
    $workspace = Workspace::factory()->create();
    $user = addProposalMember($workspace);
    $this->actingAs($user)
        ->withSession(proposalSession($workspace))
        ->post(route('proposals.proposals.store'), ['value' => '1000'])
        ->assertSessionHasErrors(['title']);
});

// --- update ---

test('editor can update a proposal', function () {
    $workspace = Workspace::factory()->create();
    $user = addProposalMember($workspace);
    $proposal = Proposal::factory()->for($workspace)->create(['title' => 'Old Title', 'created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(proposalSession($workspace))
        ->patch(route('proposals.proposals.update', $proposal), [
            'title' => 'Updated Title',
            'value' => '7500.00',
        ])
        ->assertRedirect();
    expect($proposal->fresh()->title)->toBe('Updated Title');
});

test('viewer cannot update a proposal', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addProposalMember($workspace, WorkspaceRole::Viewer);
    $proposal = Proposal::factory()->for($workspace)->create(['created_by' => $viewer->id]);
    $this->actingAs($viewer)
        ->withSession(proposalSession($workspace))
        ->patch(route('proposals.proposals.update', $proposal), ['title' => 'Viewer Edit'])
        ->assertForbidden();
});

// --- destroy ---

test('manager can delete a proposal', function () {
    $workspace = Workspace::factory()->create();
    $user = addProposalMember($workspace, WorkspaceRole::Manager);
    $proposal = Proposal::factory()->for($workspace)->create(['created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(proposalSession($workspace))
        ->delete(route('proposals.proposals.destroy', $proposal))
        ->assertRedirect();
    expect(Proposal::find($proposal->id))->toBeNull();
});

test('viewer cannot delete a proposal', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addProposalMember($workspace, WorkspaceRole::Viewer);
    $proposal = Proposal::factory()->for($workspace)->create(['created_by' => $viewer->id]);
    $this->actingAs($viewer)
        ->withSession(proposalSession($workspace))
        ->delete(route('proposals.proposals.destroy', $proposal))
        ->assertForbidden();
});

// --- counter-propose ---

test('editor can counter-propose a sent proposal', function () {
    $workspace = Workspace::factory()->create();
    $user = addProposalMember($workspace);
    $proposal = Proposal::factory()->sent()->for($workspace)->create(['created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(proposalSession($workspace))
        ->patch(route('proposals.proposals.counter-propose', $proposal), [
            'counter_title' => 'Revised Proposal',
            'counter_value' => '4500.00',
        ])
        ->assertRedirect();
    $proposal->refresh();
    expect($proposal->status)->toBe(ProposalStatus::CounterProposed);
    expect($proposal->counter_title)->toBe('Revised Proposal');
    expect($proposal->counter_by)->toBe($user->id);
});

test('viewer cannot counter-propose', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addProposalMember($workspace, WorkspaceRole::Viewer);
    $proposal = Proposal::factory()->sent()->for($workspace)->create(['created_by' => $viewer->id]);
    $this->actingAs($viewer)
        ->withSession(proposalSession($workspace))
        ->patch(route('proposals.proposals.counter-propose', $proposal), [
            'counter_title' => 'Viewer Counter',
        ])
        ->assertForbidden();
});

test('counter_title is required to counter-propose', function () {
    $workspace = Workspace::factory()->create();
    $user = addProposalMember($workspace);
    $proposal = Proposal::factory()->sent()->for($workspace)->create(['created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(proposalSession($workspace))
        ->patch(route('proposals.proposals.counter-propose', $proposal), [])
        ->assertSessionHasErrors(['counter_title']);
});

// --- accept / reject ---

test('editor can accept a proposal', function () {
    $workspace = Workspace::factory()->create();
    $user = addProposalMember($workspace);
    $proposal = Proposal::factory()->sent()->for($workspace)->create(['created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(proposalSession($workspace))
        ->patch(route('proposals.proposals.accept', $proposal))
        ->assertRedirect();
    expect($proposal->fresh()->status)->toBe(ProposalStatus::Accepted);
});

test('editor can reject a proposal', function () {
    $workspace = Workspace::factory()->create();
    $user = addProposalMember($workspace);
    $proposal = Proposal::factory()->sent()->for($workspace)->create(['created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(proposalSession($workspace))
        ->patch(route('proposals.proposals.reject', $proposal))
        ->assertRedirect();
    expect($proposal->fresh()->status)->toBe(ProposalStatus::Rejected);
});
