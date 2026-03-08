<?php

namespace App\Http\Controllers\Expenses;

use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\ExpenseCategory;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ExpenseCategoryController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        $workspace ??= Workspace::findOrFail($workspaceId);

        $this->authorize('create', [ExpenseCategory::class, $workspace]);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'color' => ['nullable', 'string', 'max:30'],
        ]);

        ExpenseCategory::create(array_merge($data, [
            'workspace_id' => $workspaceId,
        ]));

        return back()->with('success', 'Category created.');
    }

    public function update(Request $request, ExpenseCategory $expenseCategory): RedirectResponse
    {
        $this->authorize('update', $expenseCategory);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'color' => ['nullable', 'string', 'max:30'],
        ]);

        $expenseCategory->update($data);

        return back()->with('success', 'Category saved.');
    }

    public function destroy(ExpenseCategory $expenseCategory): RedirectResponse
    {
        $this->authorize('delete', $expenseCategory);

        $expenseCategory->delete();

        return back()->with('success', 'Category deleted.');
    }
}
