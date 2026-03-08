<?php

use App\Enums\WorkspaceRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\User;
use App\Models\Workspace;

function addPaymentMember(Workspace $workspace, WorkspaceRole $role = WorkspaceRole::Editor): User
{
    $user = User::factory()->create();
    $workspace->users()->attach($user, ['role' => $role->value]);

    return $user;
}

function paymentSession(Workspace $workspace): array
{
    return [SelectWorkspaceController::SESSION_KEY => $workspace->id];
}

// --- store ---

test('guests cannot record payments', function () {
    $this->post(route('invoicing.payments.store'))
        ->assertRedirect(route('login'));
});

test('editor can record a payment against an invoice', function () {
    $workspace = Workspace::factory()->create();
    $user = addPaymentMember($workspace);
    $invoice = Invoice::factory()->sent()->for($workspace)->create([
        'created_by' => $user->id,
        'issued_date' => '2026-03-01',
        'total' => 1000,
        'amount_due' => 1000,
    ]);

    $this->actingAs($user)
        ->withSession(paymentSession($workspace))
        ->post(route('invoicing.payments.store'), [
            'invoice_id' => $invoice->id,
            'amount' => '500.00',
            'paid_at' => '2026-03-15',
        ])
        ->assertRedirect();

    expect(Payment::where('invoice_id', $invoice->id)->exists())->toBeTrue();
    expect($invoice->fresh()->amount_paid)->toEqual('500.00');
});

test('viewer cannot record a payment', function () {
    $workspace = Workspace::factory()->create();
    $user = addPaymentMember($workspace, WorkspaceRole::Viewer);
    $invoice = Invoice::factory()->for($workspace)->create(['created_by' => $user->id, 'issued_date' => '2026-03-01']);

    $this->actingAs($user)
        ->withSession(paymentSession($workspace))
        ->post(route('invoicing.payments.store'), [
            'invoice_id' => $invoice->id,
            'amount' => '100',
            'paid_at' => '2026-03-15',
        ])
        ->assertForbidden();
});

test('payment cannot be recorded against another workspaces invoice', function () {
    $workspace = Workspace::factory()->create();
    $user = addPaymentMember($workspace);
    $otherWorkspace = Workspace::factory()->create();
    $invoice = Invoice::factory()->for($otherWorkspace)->create(['created_by' => $user->id, 'issued_date' => '2026-03-01']);

    $this->actingAs($user)
        ->withSession(paymentSession($workspace))
        ->post(route('invoicing.payments.store'), [
            'invoice_id' => $invoice->id,
            'amount' => '100',
            'paid_at' => '2026-03-15',
        ])
        ->assertNotFound();
});

test('invoice_id, amount and paid_at are required', function () {
    $workspace = Workspace::factory()->create();
    $user = addPaymentMember($workspace);

    $this->actingAs($user)
        ->withSession(paymentSession($workspace))
        ->post(route('invoicing.payments.store'), [])
        ->assertSessionHasErrors(['invoice_id', 'amount', 'paid_at']);
});

// --- destroy ---

test('manager can delete a payment', function () {
    $workspace = Workspace::factory()->create();
    $user = addPaymentMember($workspace, WorkspaceRole::Manager);
    $invoice = Invoice::factory()->for($workspace)->create(['created_by' => $user->id, 'issued_date' => '2026-03-01']);
    $payment = Payment::factory()->for($invoice)->for($workspace)->create(['recorded_by' => $user->id, 'paid_at' => '2026-03-01']);

    $this->actingAs($user)
        ->withSession(paymentSession($workspace))
        ->delete(route('invoicing.payments.destroy', $payment->slug))
        ->assertRedirect();

    expect(Payment::find($payment->id))->toBeNull();
});
