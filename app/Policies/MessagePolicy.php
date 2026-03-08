<?php

namespace App\Policies;

use App\Models\Message;
use App\Models\User;
use App\Models\Workspace;

class MessagePolicy
{
    public function before(User $user, string $ability): ?bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return null;
    }

    public function create(User $user, Workspace $workspace): bool
    {
        return $user->workspaceRole($workspace)->canCreate();
    }

    public function update(User $user, Message $message): bool
    {
        return $user->workspaceRole($message->workspace)->canUpdate();
    }

    public function delete(User $user, Message $message): bool
    {
        return $user->workspaceRole($message->workspace)->canDelete();
    }
}
