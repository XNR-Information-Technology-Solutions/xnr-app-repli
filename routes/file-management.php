<?php

use App\Http\Controllers\FileManagement\FileController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'workspace'])
    ->prefix('tools/file-management')
    ->name('file-management.')
    ->group(function (): void {
        Route::post('files', [FileController::class, 'store'])->name('files.store');
        Route::patch('files/{workspaceFile}', [FileController::class, 'update'])->name('files.update');
        Route::delete('files/{workspaceFile}', [FileController::class, 'destroy'])->name('files.destroy');
        Route::get('files/{workspaceFile}/download', [FileController::class, 'download'])->name('files.download');
    });
