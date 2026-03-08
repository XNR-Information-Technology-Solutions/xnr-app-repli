<?php

use App\Http\Controllers\InvitationController;
use App\Http\Controllers\PluginController;
use App\Http\Controllers\SelectWorkspaceController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return redirect()->route('login');
})->name('home');

Route::get('dashboard', function () {
    return Inertia::render('dashboard');
})->middleware(['auth', 'verified', 'workspace'])->name('dashboard');

Route::middleware(['auth', 'verified', 'workspace'])->prefix('plugins')->name('plugins.')->group(function (): void {
    Route::get('project-management', [PluginController::class, 'projectManagement'])->name('project-management');
    Route::get('crm', [PluginController::class, 'crm'])->name('crm');
    Route::get('invoicing', [PluginController::class, 'invoicing'])->name('invoicing');
    Route::get('team-management', [PluginController::class, 'teamManagement'])->name('team-management');
    Route::get('file-management', [PluginController::class, 'fileManagement'])->name('file-management');
    Route::get('analytics', [PluginController::class, 'analytics'])->name('analytics');
    Route::get('proposals', [PluginController::class, 'proposals'])->name('proposals');
    Route::get('knowledge-base', [PluginController::class, 'knowledgeBase'])->name('knowledge-base');
});

// Workspace context selection — available to all authenticated devs.
Route::middleware(['auth', 'verified'])->group(function (): void {
    Route::get('select-workspace', [SelectWorkspaceController::class, 'index'])->name('select-workspace.index');
    Route::post('select-workspace', [SelectWorkspaceController::class, 'store'])->name('select-workspace.store');
    Route::delete('select-workspace', [SelectWorkspaceController::class, 'destroy'])->name('select-workspace.destroy');

    // Dev invitation management.
    Route::get('invitations', [InvitationController::class, 'index'])->name('invitations.index');
    Route::patch('invitations/{invitation}/accept', [InvitationController::class, 'accept'])->name('invitations.accept');
    Route::patch('invitations/{invitation}/decline', [InvitationController::class, 'decline'])->name('invitations.decline');
});

require __DIR__.'/settings.php';
require __DIR__.'/admin.php';
require __DIR__.'/project-management.php';
