<?php

namespace App\Policies;

use App\Models\Expense;
use App\Models\User;
use App\Models\Workspace;

class ExpensePolicy
{
    /**
     * Superadmin and Admin bypass all policy checks.
     */
    public function before(User $user, string $ability): ?bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return null;
    }

    /**
     * Determine whether the user can create expenses.
     * Call as: authorize('create', [Expense::class, $workspace])
     */
    public function create(User $user, Workspace $workspace): bool
    {
        return $user->workspaceRole($workspace)->canCreate();
    }

    /**
     * Determine whether the user can update an expense.
     */
    public function update(User $user, Expense $expense): bool
    {
        return $user->workspaceRole($expense->workspace)->canUpdate();
    }

    /**
     * Determine whether the user can delete an expense.
     */
    public function delete(User $user, Expense $expense): bool
    {
        return $user->workspaceRole($expense->workspace)->canDelete();
    }
}
