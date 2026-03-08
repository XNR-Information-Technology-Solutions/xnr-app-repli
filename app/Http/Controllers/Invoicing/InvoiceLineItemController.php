<?php

namespace App\Http\Controllers\Invoicing;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\InvoiceLineItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class InvoiceLineItemController extends Controller
{
    public function store(Request $request, Invoice $invoice): RedirectResponse
    {
        $this->authorize('update', $invoice);

        $data = $request->validate([
            'description' => ['required', 'string', 'max:255'],
            'quantity' => ['required', 'numeric', 'min:0'],
            'unit_price' => ['required', 'numeric', 'min:0'],
            'sort_order' => ['nullable', 'integer'],
        ]);

        InvoiceLineItem::create(array_merge($data, [
            'invoice_id' => $invoice->id,
            'sort_order' => $data['sort_order'] ?? ($invoice->lineItems()->max('sort_order') + 1),
        ]));

        return back()->with('success', 'Line item added.');
    }

    public function update(Request $request, Invoice $invoice, InvoiceLineItem $lineItem): RedirectResponse
    {
        $this->authorize('update', $invoice);

        $data = $request->validate([
            'description' => ['required', 'string', 'max:255'],
            'quantity' => ['required', 'numeric', 'min:0'],
            'unit_price' => ['required', 'numeric', 'min:0'],
            'sort_order' => ['nullable', 'integer'],
        ]);

        $lineItem->update($data);

        return back()->with('success', 'Line item saved.');
    }

    public function destroy(Invoice $invoice, InvoiceLineItem $lineItem): RedirectResponse
    {
        $this->authorize('update', $invoice);

        $lineItem->delete();

        return back()->with('success', 'Line item deleted.');
    }
}
