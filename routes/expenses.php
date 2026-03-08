<?php

use App\Http\Controllers\Expenses\ExpenseCategoryController;
use App\Http\Controllers\Expenses\ExpenseController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'workspace'])
    ->prefix('tools/expenses')
    ->name('expenses.')
    ->group(function (): void {
        // Expenses
        Route::post('expenses', [ExpenseController::class, 'store'])->name('expenses.store');
        Route::patch('expenses/{expense}', [ExpenseController::class, 'update'])->name('expenses.update');
        Route::delete('expenses/{expense}', [ExpenseController::class, 'destroy'])->name('expenses.destroy');

        // Categories
        Route::post('categories', [ExpenseCategoryController::class, 'store'])->name('categories.store');
        Route::patch('categories/{expenseCategory}', [ExpenseCategoryController::class, 'update'])->name('categories.update');
        Route::delete('categories/{expenseCategory}', [ExpenseCategoryController::class, 'destroy'])->name('categories.destroy');
    });
