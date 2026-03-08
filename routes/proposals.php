<?php

use App\Http\Controllers\Proposals\ContractController;
use App\Http\Controllers\Proposals\ProposalController;
use App\Http\Controllers\Proposals\ProposalTemplateController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'workspace'])
    ->prefix('tools/proposals')
    ->name('proposals.')
    ->group(function (): void {
        // Proposals
        Route::post('proposals', [ProposalController::class, 'store'])->name('proposals.store');
        Route::patch('proposals/{proposal}', [ProposalController::class, 'update'])->name('proposals.update');
        Route::delete('proposals/{proposal}', [ProposalController::class, 'destroy'])->name('proposals.destroy');
        Route::patch('proposals/{proposal}/counter-propose', [ProposalController::class, 'counterPropose'])->name('proposals.counter-propose');
        Route::patch('proposals/{proposal}/accept', [ProposalController::class, 'accept'])->name('proposals.accept');
        Route::patch('proposals/{proposal}/reject', [ProposalController::class, 'reject'])->name('proposals.reject');

        // Contracts
        Route::post('contracts', [ContractController::class, 'store'])->name('contracts.store');
        Route::patch('contracts/{contract}', [ContractController::class, 'update'])->name('contracts.update');
        Route::delete('contracts/{contract}', [ContractController::class, 'destroy'])->name('contracts.destroy');

        // Templates
        Route::post('templates', [ProposalTemplateController::class, 'store'])->name('templates.store');
        Route::patch('templates/{proposalTemplate}', [ProposalTemplateController::class, 'update'])->name('templates.update');
        Route::delete('templates/{proposalTemplate}', [ProposalTemplateController::class, 'destroy'])->name('templates.destroy');
    });
