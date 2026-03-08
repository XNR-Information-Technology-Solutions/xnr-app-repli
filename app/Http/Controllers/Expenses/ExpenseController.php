<?php

namespace App\Http\Controllers\Expenses;

use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Expense;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        $workspace ??= Workspace::findOrFail($workspaceId);

        $this->authorize('create', [Expense::class, $workspace]);

        $data = $request->validate([
            'category_id' => ['nullable', 'integer', 'exists:expense_categories,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'amount' => ['required', 'numeric', 'min:0'],
            'currency' => ['nullable', 'string', 'max:10'],
            'status' => ['nullable', 'string', 'in:pending,approved,rejected'],
            'date' => ['required', 'date'],
            'receipt_url' => ['nullable', 'url', 'max:2048'],
            'is_billable' => ['boolean'],
        ]);

        Expense::create(array_merge($data, [
            'workspace_id' => $workspaceId,
            'created_by' => $request->user()->id,
        ]));

        return back()->with('success', 'Expense created.');
    }

    public function update(Request $request, Expense $expense): RedirectResponse
    {
        $this->authorize('update', $expense);

        $data = $request->validate([
            'category_id' => ['nullable', 'integer', 'exists:expense_categories,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'amount' => ['required', 'numeric', 'min:0'],
            'currency' => ['nullable', 'string', 'max:10'],
            'status' => ['nullable', 'string', 'in:pending,approved,rejected'],
            'date' => ['required', 'date'],
            'receipt_url' => ['nullable', 'url', 'max:2048'],
            'is_billable' => ['boolean'],
        ]);

        $expense->update($data);

        return back()->with('success', 'Expense saved.');
    }

    public function destroy(Expense $expense): RedirectResponse
    {
        $this->authorize('delete', $expense);

        $expense->delete();

        return back()->with('success', 'Expense deleted.');
    }
}
