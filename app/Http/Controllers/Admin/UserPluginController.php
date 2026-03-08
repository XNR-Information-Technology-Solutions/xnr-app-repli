<?php

namespace App\Http\Controllers\Admin;

use App\Enums\Plugin;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Enum;

class UserPluginController extends Controller
{
    /**
     * Grant a plugin to a user.
     */
    public function store(Request $request, User $user): RedirectResponse
    {
        abort_if($user->isSuperadmin(), 403);

        $data = $request->validate([
            'plugin' => ['required', 'string', new Enum(Plugin::class)],
        ]);

        $user->grantPlugin(Plugin::from($data['plugin']));

        return back()->with('success', 'Plugin granted.');
    }

    /**
     * Revoke a plugin from a user.
     */
    public function destroy(User $user, string $plugin): RedirectResponse
    {
        abort_if($user->isSuperadmin(), 403);

        $user->revokePlugin(Plugin::from($plugin));

        return back()->with('success', 'Plugin revoked.');
    }
}
