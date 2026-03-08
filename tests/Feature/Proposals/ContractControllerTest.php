<?php

use App\Enums\ContractStatus;
use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Contract;
use App\Models\User;
use App\Models\Workspace;

function addContractMember(Workspace $workspace, WorkspaceRole $role = WorkspaceRole::Editor): User
{
    $user = User::factory()->create();
    $workspace->users()->attach($user, ['role' => $role->value]);

    return $user;
}

function contractSession(Workspace $workspace): array
{
    return [SelectWorkspaceController::SESSION_KEY => $workspace->id];
}

// --- store ---

test('guests cannot create contracts', function () {
    $this->post(route('proposals.contracts.store'))
        ->assertRedirect(route('login'));
});

test('editor can create a contract', function () {
    $workspace = Workspace::factory()->create();
    $user = addContractMember($workspace);
    $this->actingAs($user)
        ->withSession(contractSession($workspace))
        ->post(route('proposals.contracts.store'), [
            'title' => 'Service Agreement',
            'value' => '10000.00',
        ])
        ->assertRedirect();
    expect(Contract::where('workspace_id', $workspace->id)->where('title', 'Service Agreement')->exists())->toBeTrue();
});

test('viewer cannot create a contract', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addContractMember($workspace, WorkspaceRole::Viewer);
    $this->actingAs($viewer)
        ->withSession(contractSession($workspace))
        ->post(route('proposals.contracts.store'), ['title' => 'Viewer Contract'])
        ->assertForbidden();
});

test('title is required to create a contract', function () {
    $workspace = Workspace::factory()->create();
    $user = addContractMember($workspace);
    $this->actingAs($user)
        ->withSession(contractSession($workspace))
        ->post(route('proposals.contracts.store'), ['value' => '1000'])
        ->assertSessionHasErrors(['title']);
});

// --- update ---

test('editor can update a contract', function () {
    $workspace = Workspace::factory()->create();
    $user = addContractMember($workspace);
    $contract = Contract::factory()->for($workspace)->create(['title' => 'Old Contract', 'created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(contractSession($workspace))
        ->patch(route('proposals.contracts.update', $contract), [
            'title' => 'Updated Contract',
            'value' => '12000.00',
        ])
        ->assertRedirect();
    expect($contract->fresh()->title)->toBe('Updated Contract');
});

test('updating status to signed sets signed_at', function () {
    $workspace = Workspace::factory()->create();
    $user = addContractMember($workspace);
    $contract = Contract::factory()->for($workspace)->create(['created_by' => $user->id, 'status' => ContractStatus::Sent->value]);
    $this->actingAs($user)
        ->withSession(contractSession($workspace))
        ->patch(route('proposals.contracts.update', $contract), [
            'title' => $contract->title,
            'status' => ContractStatus::Signed->value,
        ])
        ->assertRedirect();
    expect($contract->fresh()->signed_at)->not->toBeNull();
});

test('viewer cannot update a contract', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addContractMember($workspace, WorkspaceRole::Viewer);
    $contract = Contract::factory()->for($workspace)->create(['created_by' => $viewer->id]);
    $this->actingAs($viewer)
        ->withSession(contractSession($workspace))
        ->patch(route('proposals.contracts.update', $contract), ['title' => 'Viewer Edit'])
        ->assertForbidden();
});

// --- destroy ---

test('manager can delete a contract', function () {
    $workspace = Workspace::factory()->create();
    $user = addContractMember($workspace, WorkspaceRole::Manager);
    $contract = Contract::factory()->for($workspace)->create(['created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(contractSession($workspace))
        ->delete(route('proposals.contracts.destroy', $contract))
        ->assertRedirect();
    expect(Contract::find($contract->id))->toBeNull();
});

test('viewer cannot delete a contract', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addContractMember($workspace, WorkspaceRole::Viewer);
    $contract = Contract::factory()->for($workspace)->create(['created_by' => $viewer->id]);
    $this->actingAs($viewer)
        ->withSession(contractSession($workspace))
        ->delete(route('proposals.contracts.destroy', $contract))
        ->assertForbidden();
});
