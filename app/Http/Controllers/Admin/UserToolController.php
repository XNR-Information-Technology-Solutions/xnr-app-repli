<?php

namespace App\Http\Controllers\Admin;

use App\Enums\Tool;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Enum;

class UserToolController extends Controller
{
    /**
     * Grant a tool to a user.
     */
    public function store(Request $request, User $user): RedirectResponse
    {
        abort_if($user->isSuperadmin(), 403);

        $data = $request->validate([
            'tool' => ['required', 'string', new Enum(Tool::class)],
        ]);

        $user->grantTool(Tool::from($data['tool']));

        return back()->with('success', 'Tool granted.');
    }

    /**
     * Revoke a tool from a user.
     */
    public function destroy(User $user, string $tool): RedirectResponse
    {
        abort_if($user->isSuperadmin(), 403);

        $user->revokeTool(Tool::from($tool));

        return back()->with('success', 'Tool revoked.');
    }
}
