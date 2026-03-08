<?php

namespace App\Http\Controllers\Proposals;

use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\ProposalTemplate;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ProposalTemplateController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);
        $workspace ??= Workspace::findOrFail($workspaceId);

        $this->authorize('create', [ProposalTemplate::class, $workspace]);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'type' => ['required', 'string', 'in:proposal,contract'],
            'content' => ['nullable', 'string'],
        ]);

        ProposalTemplate::create(array_merge($data, [
            'workspace_id' => $workspaceId,
            'created_by' => $request->user()->id,
        ]));

        return back()->with('success', 'Template created.');
    }

    public function update(Request $request, ProposalTemplate $proposalTemplate): RedirectResponse
    {
        $this->authorize('update', $proposalTemplate);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'type' => ['required', 'string', 'in:proposal,contract'],
            'content' => ['nullable', 'string'],
        ]);

        $proposalTemplate->update($data);

        return back()->with('success', 'Template saved.');
    }

    public function destroy(ProposalTemplate $proposalTemplate): RedirectResponse
    {
        $this->authorize('delete', $proposalTemplate);

        $proposalTemplate->delete();

        return back()->with('success', 'Template deleted.');
    }
}
