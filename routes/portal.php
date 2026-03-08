<?php

use App\Http\Controllers\Portal\PortalController;
use App\Http\Controllers\Portal\PortalPluginController;
use Illuminate\Support\Facades\Route;

// Public entry point — token in URL, no session required.
Route::get('portal/enter/{token}', [PortalController::class, 'enter'])->name('portal.enter')->middleware('throttle:10,1');
Route::get('portal/left', [PortalController::class, 'left'])->name('portal.left');

// Authenticated portal routes — require an active portal session.
Route::middleware(['portal'])->prefix('portal')->name('portal.')->group(function (): void {
    Route::get('dashboard', [PortalController::class, 'dashboard'])->name('dashboard');
    Route::delete('leave', [PortalController::class, 'leave'])->name('leave');

    Route::prefix('plugins')->name('plugins.')->group(function (): void {
        Route::get('project-management', [PortalPluginController::class, 'projectManagement'])->name('project-management');
        Route::get('crm', [PortalPluginController::class, 'crm'])->name('crm');
        Route::get('invoicing', [PortalPluginController::class, 'invoicing'])->name('invoicing');
        Route::get('team-management', [PortalPluginController::class, 'teamManagement'])->name('team-management');
        Route::get('file-management', [PortalPluginController::class, 'fileManagement'])->name('file-management');
        Route::get('analytics', [PortalPluginController::class, 'analytics'])->name('analytics');
        Route::get('proposals', [PortalPluginController::class, 'proposals'])->name('proposals');
        Route::get('knowledge-base', [PortalPluginController::class, 'knowledgeBase'])->name('knowledge-base');
    });
});
