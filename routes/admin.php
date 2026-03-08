<?php

use App\Http\Controllers\Admin\ClientController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\WorkspaceController;
use App\Http\Controllers\Admin\WorkspaceIntegrationController;
use App\Http\Controllers\Admin\WorkspaceInvitationController;
use App\Http\Controllers\Admin\WorkspacePortalController;
use App\Http\Controllers\Admin\WorkspaceToolController;
use App\Http\Controllers\Admin\WorkspaceUserController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')
    ->middleware(['auth', 'verified', 'superadmin'])
    ->name('admin.')
    ->group(function (): void {
        // Users
        Route::get('users', [UserController::class, 'index'])->name('users.index');
        Route::get('users/{user}', [UserController::class, 'show'])->name('users.show');

        // Workspaces + dev assignment + tool assignment
        Route::get('workspaces', [WorkspaceController::class, 'index'])->name('workspaces.index');
        Route::post('workspaces', [WorkspaceController::class, 'store'])->name('workspaces.store');
        Route::get('workspaces/{workspace}', [WorkspaceController::class, 'show'])->name('workspaces.show');
        Route::patch('workspaces/{workspace}', [WorkspaceController::class, 'update'])->name('workspaces.update');
        Route::delete('workspaces/{workspace}', [WorkspaceController::class, 'destroy'])->name('workspaces.destroy');
        Route::post('workspaces/{workspace}/users', [WorkspaceUserController::class, 'store'])->name('workspaces.users.store');
        Route::put('workspaces/{workspace}/users/{user}', [WorkspaceUserController::class, 'update'])->name('workspaces.users.update');
        Route::delete('workspaces/{workspace}/users/{user}', [WorkspaceUserController::class, 'destroy'])->name('workspaces.users.destroy');
        Route::post('workspaces/{workspace}/invitations', [WorkspaceInvitationController::class, 'store'])->name('workspaces.invitations.store');
        Route::delete('workspaces/{workspace}/invitations/{invitation}', [WorkspaceInvitationController::class, 'destroy'])->name('workspaces.invitations.destroy');
        Route::post('workspaces/{workspace}/tools', [WorkspaceToolController::class, 'store'])->name('workspaces.tools.store');
        Route::patch('workspaces/{workspace}/tools/{tool}', [WorkspaceToolController::class, 'update'])->name('workspaces.tools.update');
        Route::delete('workspaces/{workspace}/tools/{tool}', [WorkspaceToolController::class, 'destroy'])->name('workspaces.tools.destroy');
        Route::post('workspaces/{workspace}/integrations', [WorkspaceIntegrationController::class, 'store'])->name('workspaces.integrations.store');
        Route::patch('workspaces/{workspace}/integrations/{integration}', [WorkspaceIntegrationController::class, 'update'])->name('workspaces.integrations.update');
        Route::delete('workspaces/{workspace}/integrations/{integration}', [WorkspaceIntegrationController::class, 'destroy'])->name('workspaces.integrations.destroy');
        Route::post('workspaces/{workspace}/portal', [WorkspacePortalController::class, 'generate'])->name('workspaces.portal.generate');
        Route::patch('workspaces/{workspace}/portal/expiry', [WorkspacePortalController::class, 'setExpiry'])->name('workspaces.portal.expiry');
        Route::delete('workspaces/{workspace}/portal', [WorkspacePortalController::class, 'revoke'])->name('workspaces.portal.revoke');

        // Clients
        Route::get('clients', [ClientController::class, 'index'])->name('clients.index');
        Route::post('clients', [ClientController::class, 'store'])->name('clients.store');
        Route::get('clients/{client}', [ClientController::class, 'show'])->name('clients.show');
        Route::patch('clients/{client}', [ClientController::class, 'update'])->name('clients.update');
        Route::delete('clients/{client}', [ClientController::class, 'destroy'])->name('clients.destroy');
    });
