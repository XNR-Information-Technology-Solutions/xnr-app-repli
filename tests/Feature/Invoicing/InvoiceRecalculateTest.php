<?php

use App\Enums\InvoiceStatus;
use App\Models\Invoice;
use App\Models\InvoiceLineItem;
use App\Models\Payment;
use App\Models\User;
use App\Models\Workspace;

// --- Line item calculations ---

test('adding a line item updates invoice subtotal and total', function () {
    $workspace = Workspace::factory()->create();
    $user = User::factory()->create();
    $invoice = Invoice::factory()->for($workspace)->create([
        'created_by' => $user->id,
        'issued_date' => '2026-03-01',
        'tax_rate' => 10,
        'discount_amount' => 0,
    ]);

    InvoiceLineItem::factory()->for($invoice)->create([
        'quantity' => 5,
        'unit_price' => 100,
    ]);

    $invoice->refresh();
    expect((float) $invoice->subtotal)->toBe(500.0);
    expect((float) $invoice->tax_amount)->toBe(50.0);
    expect((float) $invoice->total)->toBe(550.0);
    expect((float) $invoice->amount_due)->toBe(550.0);
});

test('line item amount is calculated from quantity times unit price', function () {
    $workspace = Workspace::factory()->create();
    $user = User::factory()->create();
    $invoice = Invoice::factory()->for($workspace)->create(['created_by' => $user->id, 'issued_date' => '2026-03-01']);
    $item = InvoiceLineItem::factory()->for($invoice)->create([
        'quantity' => 3.5,
        'unit_price' => 80,
    ]);

    expect((float) $item->amount)->toBe(280.0);
});

test('deleting a line item recalculates the invoice', function () {
    $workspace = Workspace::factory()->create();
    $user = User::factory()->create();
    $invoice = Invoice::factory()->for($workspace)->create([
        'created_by' => $user->id,
        'issued_date' => '2026-03-01',
        'tax_rate' => 0,
        'discount_amount' => 0,
    ]);
    $item = InvoiceLineItem::factory()->for($invoice)->create(['quantity' => 2, 'unit_price' => 200]);

    expect((float) $invoice->fresh()->subtotal)->toBe(400.0);

    $item->delete();

    expect((float) $invoice->fresh()->subtotal)->toBe(0.0);
    expect((float) $invoice->fresh()->total)->toBe(0.0);
});

// --- Payment calculations and status derivation ---

test('recording a payment updates amount_paid and amount_due', function () {
    $workspace = Workspace::factory()->create();
    $user = User::factory()->create();
    $invoice = Invoice::factory()->sent()->for($workspace)->create([
        'created_by' => $user->id,
        'issued_date' => '2026-03-01',
        'tax_rate' => 0,
        'discount_amount' => 0,
    ]);

    InvoiceLineItem::factory()->for($invoice)->create(['quantity' => 10, 'unit_price' => 100]);

    Payment::factory()->for($invoice)->for($workspace)->create([
        'recorded_by' => $user->id,
        'amount' => 400,
        'paid_at' => '2026-03-10',
    ]);

    $invoice->refresh();
    expect((float) $invoice->amount_paid)->toBe(400.0);
    expect((float) $invoice->amount_due)->toBe(600.0);
    expect($invoice->status)->toBe(InvoiceStatus::Partial);
});

test('invoice is marked paid when amount_due reaches zero', function () {
    $workspace = Workspace::factory()->create();
    $user = User::factory()->create();
    $invoice = Invoice::factory()->sent()->for($workspace)->create([
        'created_by' => $user->id,
        'issued_date' => '2026-03-01',
        'tax_rate' => 0,
        'discount_amount' => 0,
    ]);

    InvoiceLineItem::factory()->for($invoice)->create(['quantity' => 5, 'unit_price' => 100]);

    Payment::factory()->for($invoice)->for($workspace)->create([
        'recorded_by' => $user->id,
        'amount' => 500,
        'paid_at' => '2026-03-10',
    ]);

    $invoice->refresh();
    expect($invoice->status)->toBe(InvoiceStatus::Paid);
    expect($invoice->paid_at)->not->toBeNull();
});

test('deleting a payment recalculates the invoice', function () {
    $workspace = Workspace::factory()->create();
    $user = User::factory()->create();
    $invoice = Invoice::factory()->for($workspace)->create([
        'created_by' => $user->id,
        'issued_date' => '2026-03-01',
        'tax_rate' => 0,
        'discount_amount' => 0,
    ]);

    InvoiceLineItem::factory()->for($invoice)->create(['quantity' => 5, 'unit_price' => 100]);

    $payment = Payment::factory()->for($invoice)->for($workspace)->create([
        'recorded_by' => $user->id,
        'amount' => 500,
        'paid_at' => '2026-03-10',
    ]);

    $payment->delete();

    $invoice->refresh();
    expect((float) $invoice->amount_paid)->toBe(0.0);
    expect((float) $invoice->amount_due)->toBe(500.0);
});

test('void status is preserved during recalculate', function () {
    $workspace = Workspace::factory()->create();
    $user = User::factory()->create();
    $invoice = Invoice::factory()->for($workspace)->create([
        'created_by' => $user->id,
        'issued_date' => '2026-03-01',
        'status' => InvoiceStatus::Void,
        'total' => 500,
        'amount_due' => 500,
    ]);

    $invoice->recalculate();

    expect($invoice->fresh()->status)->toBe(InvoiceStatus::Void);
});

// --- Tax and discount ---

test('discount reduces the invoice total', function () {
    $workspace = Workspace::factory()->create();
    $user = User::factory()->create();
    $invoice = Invoice::factory()->for($workspace)->create([
        'created_by' => $user->id,
        'issued_date' => '2026-03-01',
        'tax_rate' => 0,
        'discount_amount' => 50,
    ]);

    InvoiceLineItem::factory()->for($invoice)->create(['quantity' => 1, 'unit_price' => 200]);

    $invoice->refresh();
    expect((float) $invoice->total)->toBe(150.0);
});
