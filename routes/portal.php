<?php

use App\Http\Controllers\Portal\PortalController;
use App\Http\Controllers\Portal\PortalToolController;
use Illuminate\Support\Facades\Route;

// Public entry point — token in URL, no session required.
Route::get('portal/enter/{token}', [PortalController::class, 'enter'])->name('portal.enter')->middleware('throttle:10,1');
Route::get('portal/left', [PortalController::class, 'left'])->name('portal.left');
Route::get('portal/expired', fn () => inertia('portal/expired'))->name('portal.expired');

// Authenticated portal routes — require an active portal session.
Route::middleware(['portal'])->prefix('portal')->name('portal.')->group(function (): void {
    Route::get('dashboard', [PortalController::class, 'dashboard'])->name('dashboard');
    Route::delete('leave', [PortalController::class, 'leave'])->name('leave');

    Route::prefix('tools')->name('tools.')->group(function (): void {
        Route::get('project-management', [PortalToolController::class, 'projectManagement'])->name('project-management');
        Route::get('meetings', [PortalToolController::class, 'meetings'])->name('meetings');
        Route::get('invoicing', [PortalToolController::class, 'invoicing'])->name('invoicing');
        Route::get('time-tracking', [PortalToolController::class, 'timeTracking'])->name('time-tracking');
        Route::get('file-management', [PortalToolController::class, 'fileManagement'])->name('file-management');
        Route::get('expenses', [PortalToolController::class, 'expenses'])->name('expenses');
        Route::get('proposals', [PortalToolController::class, 'proposals'])->name('proposals');
        Route::get('knowledge-base', [PortalToolController::class, 'knowledgeBase'])->name('knowledge-base');
    });
});
