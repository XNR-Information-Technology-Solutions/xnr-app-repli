<?php

namespace App\Http\Controllers\Proposals;

use App\Enums\ContractStatus;
use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Contract;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ContractController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);
        $workspace ??= Workspace::findOrFail($workspaceId);

        $this->authorize('create', [Contract::class, $workspace]);

        $data = $request->validate([
            'proposal_id' => ['nullable', 'integer', 'exists:proposals,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'value' => ['nullable', 'numeric', 'min:0'],
            'currency' => ['nullable', 'string', 'max:10'],
            'expires_at' => ['nullable', 'date'],
        ]);

        Contract::create(array_merge($data, [
            'workspace_id' => $workspaceId,
            'created_by' => $request->user()->id,
            'status' => ContractStatus::Draft->value,
        ]));

        return back()->with('success', 'Contract created.');
    }

    public function update(Request $request, Contract $contract): RedirectResponse
    {
        $this->authorize('update', $contract);

        $data = $request->validate([
            'proposal_id' => ['nullable', 'integer', 'exists:proposals,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'value' => ['nullable', 'numeric', 'min:0'],
            'currency' => ['nullable', 'string', 'max:10'],
            'status' => ['nullable', 'string', 'in:draft,sent,signed,active,expired,terminated'],
            'expires_at' => ['nullable', 'date'],
        ]);

        if (isset($data['status'])) {
            $newStatus = ContractStatus::from($data['status']);

            if ($newStatus === ContractStatus::Sent && $contract->status !== ContractStatus::Sent) {
                $data['sent_at'] = now();
            }

            if ($newStatus === ContractStatus::Signed && $contract->status !== ContractStatus::Signed) {
                $data['signed_at'] = now();
            }
        }

        $contract->update($data);

        return back()->with('success', 'Contract saved.');
    }

    public function destroy(Contract $contract): RedirectResponse
    {
        $this->authorize('delete', $contract);

        $contract->delete();

        return back()->with('success', 'Contract deleted.');
    }
}
