<?php

namespace App\Http\Controllers\Invoicing;

use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        $workspace ??= Workspace::findOrFail($workspaceId);

        $this->authorize('create', [Payment::class, $workspace]);

        $data = $request->validate([
            'invoice_id' => ['required', 'integer', 'exists:invoices,id'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'currency' => ['nullable', 'string', 'max:10'],
            'method' => ['nullable', 'string', 'in:bank_transfer,credit_card,cash,cheque,other'],
            'reference' => ['nullable', 'string', 'max:255'],
            'paid_at' => ['required', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        // Guard: invoice must belong to this workspace.
        $invoice = Invoice::where('id', $data['invoice_id'])
            ->where('workspace_id', $workspaceId)
            ->firstOrFail();

        Payment::create(array_merge($data, [
            'invoice_id' => $invoice->id,
            'workspace_id' => $workspaceId,
            'recorded_by' => $request->user()->id,
        ]));

        return back()->with('success', 'Payment recorded.');
    }

    public function update(Request $request, Payment $payment): RedirectResponse
    {
        $this->authorize('update', $payment);

        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'currency' => ['nullable', 'string', 'max:10'],
            'method' => ['nullable', 'string', 'in:bank_transfer,credit_card,cash,cheque,other'],
            'reference' => ['nullable', 'string', 'max:255'],
            'paid_at' => ['required', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        $payment->update($data);

        return back()->with('success', 'Payment saved.');
    }

    public function destroy(Payment $payment): RedirectResponse
    {
        $this->authorize('delete', $payment);

        $payment->delete();

        return back()->with('success', 'Payment deleted.');
    }
}
