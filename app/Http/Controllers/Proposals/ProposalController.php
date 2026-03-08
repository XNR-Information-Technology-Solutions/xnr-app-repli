<?php

namespace App\Http\Controllers\Proposals;

use App\Enums\ProposalStatus;
use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Proposal;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ProposalController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);
        $workspace ??= Workspace::findOrFail($workspaceId);

        $this->authorize('create', [Proposal::class, $workspace]);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'value' => ['nullable', 'numeric', 'min:0'],
            'currency' => ['nullable', 'string', 'max:10'],
            'due_date' => ['nullable', 'date'],
        ]);

        Proposal::create(array_merge($data, [
            'workspace_id' => $workspaceId,
            'created_by' => $request->user()->id,
            'status' => ProposalStatus::Draft->value,
        ]));

        return back()->with('success', 'Proposal created.');
    }

    public function update(Request $request, Proposal $proposal): RedirectResponse
    {
        $this->authorize('update', $proposal);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'value' => ['nullable', 'numeric', 'min:0'],
            'currency' => ['nullable', 'string', 'max:10'],
            'due_date' => ['nullable', 'date'],
            'status' => ['nullable', 'string', 'in:draft,sent,counter_proposed,accepted,rejected,expired'],
        ]);

        if (isset($data['status']) && $data['status'] === ProposalStatus::Sent->value && $proposal->status !== ProposalStatus::Sent) {
            $data['sent_at'] = now();
        }

        $proposal->update($data);

        return back()->with('success', 'Proposal saved.');
    }

    public function destroy(Proposal $proposal): RedirectResponse
    {
        $this->authorize('delete', $proposal);

        $proposal->delete();

        return back()->with('success', 'Proposal deleted.');
    }

    /**
     * Submit a counter-proposal on behalf of the workspace team.
     */
    public function counterPropose(Request $request, Proposal $proposal): RedirectResponse
    {
        $this->authorize('counterPropose', $proposal);

        $data = $request->validate([
            'counter_title' => ['required', 'string', 'max:255'],
            'counter_description' => ['nullable', 'string'],
            'counter_value' => ['nullable', 'numeric', 'min:0'],
        ]);

        $proposal->update(array_merge($data, [
            'status' => ProposalStatus::CounterProposed->value,
            'counter_by' => $request->user()->id,
            'counter_at' => now(),
        ]));

        return back()->with('success', 'Counter-proposal submitted.');
    }

    /**
     * Accept the proposal (or counter-proposal).
     */
    public function accept(Request $request, Proposal $proposal): RedirectResponse
    {
        $this->authorize('update', $proposal);

        $proposal->update(['status' => ProposalStatus::Accepted->value]);

        return back()->with('success', 'Proposal accepted.');
    }

    /**
     * Reject the proposal.
     */
    public function reject(Request $request, Proposal $proposal): RedirectResponse
    {
        $this->authorize('update', $proposal);

        $proposal->update(['status' => ProposalStatus::Rejected->value]);

        return back()->with('success', 'Proposal rejected.');
    }
}
