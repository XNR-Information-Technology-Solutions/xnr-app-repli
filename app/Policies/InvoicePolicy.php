<?php

namespace App\Policies;

use App\Models\Invoice;
use App\Models\User;
use App\Models\Workspace;

class InvoicePolicy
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
     * Determine whether the user can create invoices.
     * Call as: authorize('create', [Invoice::class, $workspace])
     */
    public function create(User $user, Workspace $workspace): bool
    {
        return $user->workspaceRole($workspace)->canCreate();
    }

    /**
     * Determine whether the user can update an invoice.
     */
    public function update(User $user, Invoice $invoice): bool
    {
        return $user->workspaceRole($invoice->workspace)->canUpdate();
    }

    /**
     * Determine whether the user can delete an invoice.
     */
    public function delete(User $user, Invoice $invoice): bool
    {
        return $user->workspaceRole($invoice->workspace)->canDelete();
    }
}
