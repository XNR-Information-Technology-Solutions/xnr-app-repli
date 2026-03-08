<?php

use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\ExpenseCategory;
use App\Models\User;
use App\Models\Workspace;

function addCategoryMember(Workspace $workspace, WorkspaceRole $role = WorkspaceRole::Editor): User
{
    $user = User::factory()->create();
    $workspace->users()->attach($user, ['role' => $role->value]);

    return $user;
}

function categorySession(Workspace $workspace): array
{
    return [SelectWorkspaceController::SESSION_KEY => $workspace->id];
}

// --- store ---

test('guests cannot create expense categories', function () {
    $this->post(route('expenses.categories.store'))
        ->assertRedirect(route('login'));
});

test('editor can create an expense category', function () {
    $workspace = Workspace::factory()->create();
    $user = addCategoryMember($workspace);
    $this->actingAs($user)
        ->withSession(categorySession($workspace))
        ->post(route('expenses.categories.store'), ['name' => 'Travel', 'color' => 'blue'])
        ->assertRedirect();
    expect(ExpenseCategory::where('workspace_id', $workspace->id)->where('name', 'Travel')->exists())->toBeTrue();
});

test('viewer cannot create an expense category', function () {
    $workspace = Workspace::factory()->create();
    $user = addCategoryMember($workspace, WorkspaceRole::Viewer);
    $this->actingAs($user)
        ->withSession(categorySession($workspace))
        ->post(route('expenses.categories.store'), ['name' => 'Secret category'])
        ->assertForbidden();
});

test('name is required to create a category', function () {
    $workspace = Workspace::factory()->create();
    $user = addCategoryMember($workspace);
    $this->actingAs($user)
        ->withSession(categorySession($workspace))
        ->post(route('expenses.categories.store'), [])
        ->assertSessionHasErrors(['name']);
});

// --- update ---

test('editor can update an expense category', function () {
    $workspace = Workspace::factory()->create();
    $user = addCategoryMember($workspace);
    $category = ExpenseCategory::factory()->for($workspace)->create(['name' => 'Old name']);
    $this->actingAs($user)
        ->withSession(categorySession($workspace))
        ->patch(route('expenses.categories.update', $category), ['name' => 'New name'])
        ->assertRedirect();
    expect($category->fresh()->name)->toBe('New name');
});

test('viewer cannot update an expense category', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addCategoryMember($workspace, WorkspaceRole::Viewer);
    $category = ExpenseCategory::factory()->for($workspace)->create();
    $this->actingAs($viewer)
        ->withSession(categorySession($workspace))
        ->patch(route('expenses.categories.update', $category), ['name' => 'Viewer edit'])
        ->assertForbidden();
});

// --- destroy ---

test('manager can delete an expense category', function () {
    $workspace = Workspace::factory()->create();
    $user = addCategoryMember($workspace, WorkspaceRole::Manager);
    $category = ExpenseCategory::factory()->for($workspace)->create();
    $this->actingAs($user)
        ->withSession(categorySession($workspace))
        ->delete(route('expenses.categories.destroy', $category))
        ->assertRedirect();
    expect(ExpenseCategory::find($category->id))->toBeNull();
});

test('viewer cannot delete an expense category', function () {
    $workspace = Workspace::factory()->create();
    $viewer = addCategoryMember($workspace, WorkspaceRole::Viewer);
    $category = ExpenseCategory::factory()->for($workspace)->create();
    $this->actingAs($viewer)
        ->withSession(categorySession($workspace))
        ->delete(route('expenses.categories.destroy', $category))
        ->assertForbidden();
});
