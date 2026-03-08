<?php

namespace App\Policies;

use App\Models\ExpenseCategory;
use App\Models\User;
use App\Models\Workspace;

class ExpenseCategoryPolicy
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
     * Determine whether the user can create expense categories.
     * Call as: authorize('create', [ExpenseCategory::class, $workspace])
     */
    public function create(User $user, Workspace $workspace): bool
    {
        return $user->workspaceRole($workspace)->canCreate();
    }

    /**
     * Determine whether the user can update an expense category.
     */
    public function update(User $user, ExpenseCategory $expenseCategory): bool
    {
        return $user->workspaceRole($expenseCategory->workspace)->canUpdate();
    }

    /**
     * Determine whether the user can delete an expense category.
     */
    public function delete(User $user, ExpenseCategory $expenseCategory): bool
    {
        return $user->workspaceRole($expenseCategory->workspace)->canDelete();
    }
}
