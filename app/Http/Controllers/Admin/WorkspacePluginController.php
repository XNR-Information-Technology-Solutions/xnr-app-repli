<?php

namespace App\Http\Controllers\Admin;

use App\Enums\Plugin;
use App\Enums\PortalRole;
use App\Http\Controllers\Controller;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Enum;

class WorkspacePluginController extends Controller
{
    /**
     * Enable a plugin for a workspace.
     */
    public function store(Request $request, Workspace $workspace): RedirectResponse
    {
        $data = $request->validate([
            'plugin' => ['required', 'string', new Enum(Plugin::class)],
        ]);

        $workspace->enablePlugin(Plugin::from($data['plugin']));

        return back()->with('success', 'Plugin enabled.');
    }

    /**
     * Update the tab configuration and/or portal role for an enabled plugin.
     */
    public function update(Request $request, Workspace $workspace, string $plugin): RedirectResponse
    {
        $pluginEnum = Plugin::from($plugin);
        $record = $workspace->workspacePlugins()->where('plugin', $plugin);
        $updates = [];

        if ($request->has('tabs')) {
            $availableKeys = collect($pluginEnum->availableTabs())->pluck('key')->all();
            $data = $request->validate([
                'tabs' => ['required', 'array', 'min:1'],
                'tabs.*' => ['string', 'in:'.implode(',', $availableKeys)],
            ]);
            $allTabs = collect($pluginEnum->availableTabs())->keyBy('key');
            $selectedTabs = collect($data['tabs'])
                ->map(fn (string $key) => $allTabs->get($key))
                ->filter()
                ->values()
                ->all();
            $updates['tabs'] = json_encode($selectedTabs);
        }

        if ($request->has('portal_role')) {
            $data = $request->validate([
                'portal_role' => ['required', new Enum(PortalRole::class)],
            ]);
            $updates['portal_role'] = $data['portal_role'];
        }

        if (! empty($updates)) {
            $record->update($updates);
        }

        return back()->with('success', 'Plugin saved.');
    }

    /**
     * Disable a plugin for a workspace.
     */
    public function destroy(Workspace $workspace, string $plugin): RedirectResponse
    {
        $workspace->disablePlugin(Plugin::from($plugin));

        return back()->with('success', 'Plugin disabled.');
    }
}
