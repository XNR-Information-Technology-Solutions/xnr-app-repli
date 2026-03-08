<?php

use App\Http\Controllers\TimeTracking\TimeEntryController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'workspace'])
    ->prefix('tools/time-tracking')
    ->name('time-tracking.')
    ->group(function (): void {
        Route::post('entries', [TimeEntryController::class, 'store'])->name('entries.store');
        Route::post('entries/mark-invoiced', [TimeEntryController::class, 'markInvoiced'])->name('entries.mark-invoiced');
        Route::patch('entries/{timeEntry}', [TimeEntryController::class, 'update'])->name('entries.update');
        Route::delete('entries/{timeEntry}', [TimeEntryController::class, 'destroy'])->name('entries.destroy');
    });
