<?php

use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Expense;
use App\Models\User;
use App\Models\Workspace;

function addExpenseMember(Workspace $workspace, WorkspaceRole $role = WorkspaceRole::Editor): User
{
    $user = User::factory()->create();
    $workspace->users()->attach($user, ['role' => $role->value]);

    return $user;
}

function expenseSession(Workspace $workspace): array
{
    return [SelectWorkspaceController::SESSION_KEY => $workspace->id];
}

// --- store ---

test('guests cannot create expenses', function () {
    $this->post(route('expenses.expenses.store'))
        ->assertRedirect(route('login'));
});

test('editor can create an expense', function () {
    $workspace = Workspace::factory()->create();
    $user = addExpenseMember($workspace);
    $this->actingAs($user)
        ->withSession(expenseSession($workspace))
        ->post(route('expenses.expenses.store'), [
            'title' => 'Flight to conference',
            'amount' => '350.00',
            'date' => '2026-06-01',
        ])
        ->assertRedirect();
    expect(Expense::where('workspace_id', $workspace->id)->where('title', 'Flight to conference')->exists())->toBeTrue();
});

test('viewer cannot create an expense', function () {
    $workspace = Workspace::factory()->create();
    $user = addExpenseMember($workspace, WorkspaceRole::Viewer);
    $this->actingAs($user)
        ->withSession(expenseSession($workspace))
        ->post(route('expenses.expenses.store'), [
            'title' => 'Secret expense',
            'amount' => '100',
            'date' => '2026-06-01',
        ])
        ->assertForbidden();
});

test('title is required to create an expense', function () {
    $workspace = Workspace::factory()->create();
    $user = addExpenseMember($workspace);
    $this->actingAs($user)
        ->withSession(expenseSession($workspace))
        ->post(route('expenses.expenses.store'), ['amount' => '100', 'date' => '2026-06-01'])
        ->assertSessionHasErrors(['title']);
});

test('amount is required to create an expense', function () {
    $workspace = Workspace::factory()->create();
    $user = addExpenseMember($workspace);
    $this->actingAs($user)
        ->withSession(expenseSession($workspace))
        ->post(route('expenses.expenses.store'), ['title' => 'No amount', 'date' => '2026-06-01'])
        ->assertSessionHasErrors(['amount']);
});

test('date is required to create an expense', function () {
    $workspace = Workspace::factory()->create();
    $user = addExpenseMember($workspace);
    $this->actingAs($user)
        ->withSession(expenseSession($workspace))
        ->post(route('expenses.expenses.store'), ['title' => 'No date', 'amount' => '100'])
        ->assertSessionHasErrors(['date']);
});

// --- update ---

test('editor can update an expense', function () {
    $workspace = Workspace::factory()->create();
    $user = addExpenseMember($workspace);
    $expense = Expense::factory()->for($workspace)->create(['title' => 'Old title', 'created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(expenseSession($workspace))
        ->patch(route('expenses.expenses.update', $expense), [
            'title' => 'New title',
            'amount' => '500',
            'date' => '2026-06-15',
        ])
        ->assertRedirect();
    expect($expense->fresh()->title)->toBe('New title');
});

test('viewer cannot update an expense', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addExpenseMember($workspace, WorkspaceRole::Viewer);
    $expense = Expense::factory()->for($workspace)->create(['created_by' => $viewer->id]);
    $this->actingAs($viewer)
        ->withSession(expenseSession($workspace))
        ->patch(route('expenses.expenses.update', $expense), [
            'title' => 'Viewer edit',
            'amount' => '50',
            'date' => '2026-06-15',
        ])
        ->assertForbidden();
});

// --- destroy ---

test('manager can delete an expense', function () {
    $workspace = Workspace::factory()->create();
    $user = addExpenseMember($workspace, WorkspaceRole::Manager);
    $expense = Expense::factory()->for($workspace)->create(['created_by' => $user->id]);
    $this->actingAs($user)
        ->withSession(expenseSession($workspace))
        ->delete(route('expenses.expenses.destroy', $expense))
        ->assertRedirect();
    expect(Expense::find($expense->id))->toBeNull();
});

test('viewer cannot delete an expense', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addExpenseMember($workspace, WorkspaceRole::Viewer);
    $expense = Expense::factory()->for($workspace)->create(['created_by' => $viewer->id]);
    $this->actingAs($viewer)
        ->withSession(expenseSession($workspace))
        ->delete(route('expenses.expenses.destroy', $expense))
        ->assertForbidden();
});
