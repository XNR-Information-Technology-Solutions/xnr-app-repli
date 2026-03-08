<?php

namespace App\Http\Controllers\Admin;

use App\Enums\PortalRole;
use App\Enums\Tool;
use App\Http\Controllers\Controller;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Enum;

class WorkspaceToolController extends Controller
{
    /**
     * Enable a tool for a workspace.
     */
    public function store(Request $request, Workspace $workspace): RedirectResponse
    {
        $data = $request->validate([
            'tool' => ['required', 'string', new Enum(Tool::class)],
        ]);

        $workspace->enableTool(Tool::from($data['tool']));

        return back()->with('success', 'Tool enabled.');
    }

    /**
     * Update the tab configuration and/or portal role for an enabled tool.
     */
    public function update(Request $request, Workspace $workspace, string $tool): RedirectResponse
    {
        $toolEnum = Tool::from($tool);
        $record = $workspace->workspaceTools()->where('tool', $tool);
        $updates = [];

        if ($request->has('tabs')) {
            $availableKeys = collect($toolEnum->availableTabs())->pluck('key')->all();
            $data = $request->validate([
                'tabs' => ['required', 'array', 'min:1'],
                'tabs.*' => ['string', 'in:'.implode(',', $availableKeys)],
            ]);
            $allTabs = collect($toolEnum->availableTabs())->keyBy('key');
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

        return back()->with('success', 'Tool saved.');
    }

    /**
     * Disable a tool for a workspace.
     */
    public function destroy(Workspace $workspace, string $tool): RedirectResponse
    {
        $workspace->disableTool(Tool::from($tool));

        return back()->with('success', 'Tool disabled.');
    }
}
