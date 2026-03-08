<?php

use App\Http\Controllers\Invoicing\InvoiceController;
use App\Http\Controllers\Invoicing\InvoiceLineItemController;
use App\Http\Controllers\Invoicing\PaymentController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'workspace'])
    ->prefix('tools/invoicing')
    ->name('invoicing.')
    ->group(function (): void {
        // Invoices
        Route::post('invoices', [InvoiceController::class, 'store'])->name('invoices.store');
        Route::patch('invoices/{invoice}', [InvoiceController::class, 'update'])->name('invoices.update');
        Route::delete('invoices/{invoice}', [InvoiceController::class, 'destroy'])->name('invoices.destroy');
        Route::patch('invoices/{invoice}/send', [InvoiceController::class, 'send'])->name('invoices.send');
        Route::patch('invoices/{invoice}/void', [InvoiceController::class, 'markVoid'])->name('invoices.void');

        // Line items
        Route::post('invoices/{invoice}/line-items', [InvoiceLineItemController::class, 'store'])->name('invoices.line-items.store');
        Route::patch('invoices/{invoice}/line-items/{lineItem}', [InvoiceLineItemController::class, 'update'])->name('invoices.line-items.update');
        Route::delete('invoices/{invoice}/line-items/{lineItem}', [InvoiceLineItemController::class, 'destroy'])->name('invoices.line-items.destroy');

        // Payments
        Route::post('payments', [PaymentController::class, 'store'])->name('payments.store');
        Route::patch('payments/{payment}', [PaymentController::class, 'update'])->name('payments.update');
        Route::delete('payments/{payment}', [PaymentController::class, 'destroy'])->name('payments.destroy');
    });
