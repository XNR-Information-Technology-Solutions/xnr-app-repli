<?php

namespace App\Policies;

use App\Models\Payment;
use App\Models\User;
use App\Models\Workspace;

class PaymentPolicy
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
     * Determine whether the user can record payments.
     * Call as: authorize('create', [Payment::class, $workspace])
     */
    public function create(User $user, Workspace $workspace): bool
    {
        return $user->workspaceRole($workspace)->canCreate();
    }

    /**
     * Determine whether the user can update a payment.
     */
    public function update(User $user, Payment $payment): bool
    {
        return $user->workspaceRole($payment->workspace)->canUpdate();
    }

    /**
     * Determine whether the user can delete a payment.
     */
    public function delete(User $user, Payment $payment): bool
    {
        return $user->workspaceRole($payment->workspace)->canDelete();
    }
}
