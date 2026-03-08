<?php

use App\Enums\InvoiceStatus;
use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Invoice;
use App\Models\User;
use App\Models\Workspace;

function addInvoiceMember(Workspace $workspace, WorkspaceRole $role = WorkspaceRole::Editor): User
{
    $user = User::factory()->create();
    $workspace->users()->attach($user, ['role' => $role->value]);

    return $user;
}

function invoiceSession(Workspace $workspace): array
{
    return [SelectWorkspaceController::SESSION_KEY => $workspace->id];
}

// --- store ---

test('guests cannot create invoices', function () {
    $this->post(route('invoicing.invoices.store'))
        ->assertRedirect(route('login'));
});

test('editor can create an invoice', function () {
    $workspace = Workspace::factory()->create();
    $user = addInvoiceMember($workspace);

    $this->actingAs($user)
        ->withSession(invoiceSession($workspace))
        ->post(route('invoicing.invoices.store'), [
            'title' => 'March Retainer',
            'issued_date' => '2026-03-01',
            'due_date' => '2026-03-31',
        ])
        ->assertRedirect();

    $invoice = Invoice::where('workspace_id', $workspace->id)->where('title', 'March Retainer')->first();
    expect($invoice)->not->toBeNull();
    expect($invoice->number)->toStartWith('INV-2026-');
    expect($invoice->status)->toBe(InvoiceStatus::Draft);
});

test('viewer cannot create an invoice', function () {
    $workspace = Workspace::factory()->create();
    $user = addInvoiceMember($workspace, WorkspaceRole::Viewer);

    $this->actingAs($user)
        ->withSession(invoiceSession($workspace))
        ->post(route('invoicing.invoices.store'), [
            'title' => 'Sneaky invoice',
            'issued_date' => '2026-03-01',
        ])
        ->assertForbidden();
});

test('title and issued_date are required', function () {
    $workspace = Workspace::factory()->create();
    $user = addInvoiceMember($workspace);

    $this->actingAs($user)
        ->withSession(invoiceSession($workspace))
        ->post(route('invoicing.invoices.store'), [])
        ->assertSessionHasErrors(['title', 'issued_date']);
});

test('invoice numbers increment per workspace', function () {
    $workspace = Workspace::factory()->create();
    $user = addInvoiceMember($workspace);
    $session = invoiceSession($workspace);

    $this->actingAs($user)->withSession($session)->post(route('invoicing.invoices.store'), [
        'title' => 'Invoice One', 'issued_date' => '2026-03-01',
    ]);
    $this->actingAs($user)->withSession($session)->post(route('invoicing.invoices.store'), [
        'title' => 'Invoice Two', 'issued_date' => '2026-03-02',
    ]);

    $numbers = Invoice::where('workspace_id', $workspace->id)->pluck('number')->sort()->values();
    expect($numbers[0])->toBe('INV-2026-001');
    expect($numbers[1])->toBe('INV-2026-002');
});

// --- update ---

test('editor can update an invoice', function () {
    $workspace = Workspace::factory()->create();
    $user = addInvoiceMember($workspace);
    $invoice = Invoice::factory()->for($workspace)->create([
        'created_by' => $user->id,
        'title' => 'Old Title',
        'issued_date' => '2026-03-01',
    ]);

    $this->actingAs($user)
        ->withSession(invoiceSession($workspace))
        ->patch(route('invoicing.invoices.update', $invoice->slug), [
            'title' => 'New Title',
            'issued_date' => '2026-03-01',
        ])
        ->assertRedirect();

    expect($invoice->fresh()->title)->toBe('New Title');
});

test('viewer cannot update an invoice', function () {
    $workspace = Workspace::factory()->create();
    $user = addInvoiceMember($workspace, WorkspaceRole::Viewer);
    $invoice = Invoice::factory()->for($workspace)->create(['created_by' => $user->id, 'issued_date' => '2026-03-01']);

    $this->actingAs($user)
        ->withSession(invoiceSession($workspace))
        ->patch(route('invoicing.invoices.update', $invoice->slug), [
            'title' => 'Hacked', 'issued_date' => '2026-03-01',
        ])
        ->assertForbidden();
});

// --- send ---

test('editor can mark a draft invoice as sent', function () {
    $workspace = Workspace::factory()->create();
    $user = addInvoiceMember($workspace);
    $invoice = Invoice::factory()->draft()->for($workspace)->create([
        'created_by' => $user->id,
        'issued_date' => '2026-03-01',
    ]);

    $this->actingAs($user)
        ->withSession(invoiceSession($workspace))
        ->patch(route('invoicing.invoices.send', $invoice->slug))
        ->assertRedirect();

    expect($invoice->fresh()->status)->toBe(InvoiceStatus::Sent);
    expect($invoice->fresh()->sent_at)->not->toBeNull();
});

test('void invoice cannot be sent', function () {
    $workspace = Workspace::factory()->create();
    $user = addInvoiceMember($workspace);
    $invoice = Invoice::factory()->for($workspace)->create([
        'created_by' => $user->id,
        'status' => InvoiceStatus::Void,
        'issued_date' => '2026-03-01',
    ]);

    $this->actingAs($user)
        ->withSession(invoiceSession($workspace))
        ->patch(route('invoicing.invoices.send', $invoice->slug))
        ->assertSessionHasErrors('invoice');
});

// --- void ---

test('editor can void an invoice', function () {
    $workspace = Workspace::factory()->create();
    $user = addInvoiceMember($workspace);
    $invoice = Invoice::factory()->sent()->for($workspace)->create([
        'created_by' => $user->id,
        'issued_date' => '2026-03-01',
    ]);

    $this->actingAs($user)
        ->withSession(invoiceSession($workspace))
        ->patch(route('invoicing.invoices.void', $invoice->slug))
        ->assertRedirect();

    expect($invoice->fresh()->status)->toBe(InvoiceStatus::Void);
});

// --- destroy ---

test('manager can delete an invoice', function () {
    $workspace = Workspace::factory()->create();
    $user = addInvoiceMember($workspace, WorkspaceRole::Manager);
    $invoice = Invoice::factory()->for($workspace)->create(['created_by' => $user->id, 'issued_date' => '2026-03-01']);

    $this->actingAs($user)
        ->withSession(invoiceSession($workspace))
        ->delete(route('invoicing.invoices.destroy', $invoice->slug))
        ->assertRedirect();

    expect(Invoice::find($invoice->id))->toBeNull();
});

test('viewer cannot delete an invoice', function () {
    $workspace = Workspace::factory()->create();
    $user = addInvoiceMember($workspace, WorkspaceRole::Viewer);
    $invoice = Invoice::factory()->for($workspace)->create(['created_by' => $user->id, 'issued_date' => '2026-03-01']);

    $this->actingAs($user)
        ->withSession(invoiceSession($workspace))
        ->delete(route('invoicing.invoices.destroy', $invoice->slug))
        ->assertForbidden();
});
