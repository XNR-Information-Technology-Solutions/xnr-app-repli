<?php

namespace App\Http\Controllers\Admin;

use App\Enums\Integration;
use App\Http\Controllers\Controller;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Enum;

class WorkspaceIntegrationController extends Controller
{
    /**
     * Enable an integration for a workspace.
     */
    public function store(Request $request, Workspace $workspace): RedirectResponse
    {
        $data = $request->validate([
            'integration' => ['required', 'string', new Enum(Integration::class)],
        ]);

        $workspace->enableIntegration(Integration::from($data['integration']));

        return back()->with('success', 'Integration enabled.');
    }

    /**
     * Update the workspace-specific config for an enabled integration.
     */
    public function update(Request $request, Workspace $workspace, string $integration): RedirectResponse
    {
        $integrationEnum = Integration::from($integration);

        $rules = array_merge(
            ['config' => ['required', 'array']],
            collect($integrationEnum->validationRules())
                ->mapWithKeys(fn ($rule, $key) => ["config.{$key}" => $rule])
                ->all(),
        );

        $data = $request->validate($rules);

        $record = $workspace->integrations()
            ->where('integration', $integration)
            ->first();

        if ($record) {
            $record->config = $data['config'];
            $record->save();
        }

        return back()->with('success', 'Integration saved.');
    }

    /**
     * Disable an integration for a workspace.
     */
    public function destroy(Workspace $workspace, string $integration): RedirectResponse
    {
        $workspace->disableIntegration(Integration::from($integration));

        return back()->with('success', 'Integration disabled.');
    }
}
