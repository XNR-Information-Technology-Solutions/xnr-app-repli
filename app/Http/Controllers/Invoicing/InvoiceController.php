<?php

namespace App\Http\Controllers\Invoicing;

use App\Enums\InvoiceStatus;
use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\InvoiceLineItem;
use App\Models\TimeEntry;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class InvoiceController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        $workspace ??= Workspace::findOrFail($workspaceId);

        $this->authorize('create', [Invoice::class, $workspace]);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'currency' => ['nullable', 'string', 'max:10'],
            'tax_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'discount_amount' => ['nullable', 'numeric', 'min:0'],
            'issued_date' => ['required', 'date'],
            'due_date' => ['nullable', 'date', 'after_or_equal:issued_date'],
            'notes' => ['nullable', 'string'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'line_items' => ['nullable', 'array'],
            'line_items.*.description' => ['required', 'string', 'max:255'],
            'line_items.*.quantity' => ['required', 'numeric', 'min:0'],
            'line_items.*.unit_price' => ['required', 'numeric', 'min:0'],
            'line_items.*.sort_order' => ['nullable', 'integer'],
            'line_items.*.time_entry_id' => ['nullable', 'integer', 'exists:time_entries,id'],
            'line_items.*.expense_id' => ['nullable', 'integer', 'exists:expenses,id'],
            'time_entry_ids' => ['nullable', 'array'],
            'time_entry_ids.*' => ['integer', 'exists:time_entries,id'],
            'expense_ids' => ['nullable', 'array'],
            'expense_ids.*' => ['integer', 'exists:expenses,id'],
        ]);

        DB::transaction(function () use ($data, $workspaceId, $request): void {
            $invoice = Invoice::create([
                'workspace_id' => $workspaceId,
                'created_by' => $request->user()->id,
                'project_id' => $data['project_id'] ?? null,
                'title' => $data['title'],
                'description' => $data['description'] ?? null,
                'currency' => $data['currency'] ?? 'USD',
                'tax_rate' => $data['tax_rate'] ?? 0,
                'discount_amount' => $data['discount_amount'] ?? 0,
                'issued_date' => $data['issued_date'],
                'due_date' => $data['due_date'] ?? null,
                'notes' => $data['notes'] ?? null,
                'from_time_entries' => ! empty($data['time_entry_ids']),
            ]);

            $sortOrder = 0;

            // Manual line items.
            foreach ($data['line_items'] ?? [] as $item) {
                InvoiceLineItem::create([
                    'invoice_id' => $invoice->id,
                    'description' => $item['description'],
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'sort_order' => $item['sort_order'] ?? $sortOrder++,
                    'time_entry_id' => $item['time_entry_id'] ?? null,
                    'expense_id' => $item['expense_id'] ?? null,
                ]);
            }

            // Pull in unbilled time entries.
            foreach ($data['time_entry_ids'] ?? [] as $entryId) {
                $entry = TimeEntry::find($entryId);
                if ($entry && $entry->billable && ! $entry->invoiced) {
                    $hours = round($entry->duration_seconds / 3600, 2);
                    InvoiceLineItem::create([
                        'invoice_id' => $invoice->id,
                        'time_entry_id' => $entry->id,
                        'description' => $entry->description ?? 'Time entry',
                        'quantity' => $hours,
                        'unit_price' => 0,
                        'sort_order' => $sortOrder++,
                    ]);
                    $entry->update(['invoiced' => true]);
                }
            }

            // Pull in unbilled expenses.
            foreach ($data['expense_ids'] ?? [] as $expenseId) {
                $expense = Expense::find($expenseId);
                if ($expense && $expense->is_billable && $expense->invoiced_at === null) {
                    InvoiceLineItem::create([
                        'invoice_id' => $invoice->id,
                        'expense_id' => $expense->id,
                        'description' => $expense->title,
                        'quantity' => 1,
                        'unit_price' => $expense->amount,
                        'sort_order' => $sortOrder++,
                    ]);
                    $expense->update(['invoiced_at' => now()]);
                }
            }
        });

        return back()->with('success', 'Invoice created.');
    }

    public function update(Request $request, Invoice $invoice): RedirectResponse
    {
        $this->authorize('update', $invoice);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'currency' => ['nullable', 'string', 'max:10'],
            'tax_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'discount_amount' => ['nullable', 'numeric', 'min:0'],
            'issued_date' => ['required', 'date'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
        ]);

        $invoice->update($data);
        $invoice->recalculate();

        return back()->with('success', 'Invoice saved.');
    }

    public function destroy(Invoice $invoice): RedirectResponse
    {
        $this->authorize('delete', $invoice);

        // Restore linked time entries and expenses so they can be billed again.
        $invoice->lineItems()->whereNotNull('time_entry_id')->with('timeEntry')->get()
            ->each(fn (InvoiceLineItem $item) => $item->timeEntry?->update(['invoiced' => false]));

        $invoice->lineItems()->whereNotNull('expense_id')->with('expense')->get()
            ->each(fn (InvoiceLineItem $item) => $item->expense?->update(['invoiced_at' => null]));

        $invoice->delete();

        return back()->with('success', 'Invoice deleted.');
    }

    public function send(Invoice $invoice): RedirectResponse
    {
        $this->authorize('update', $invoice);

        if ($invoice->status === InvoiceStatus::Void) {
            return back()->withErrors(['invoice' => 'A voided invoice cannot be sent.']);
        }

        $invoice->update([
            'status' => InvoiceStatus::Sent,
            'sent_at' => now(),
        ]);

        return back()->with('success', 'Invoice marked as sent.');
    }

    public function markVoid(Invoice $invoice): RedirectResponse
    {
        $this->authorize('update', $invoice);

        $invoice->update(['status' => InvoiceStatus::Void]);

        return back()->with('success', 'Invoice voided.');
    }
}
