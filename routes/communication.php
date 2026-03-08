<?php

use App\Http\Controllers\Communication\AnnouncementController;
use App\Http\Controllers\Communication\MessageController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'workspace'])
    ->prefix('tools/communication')
    ->name('communication.')
    ->group(function (): void {
        // Messages
        Route::post('messages', [MessageController::class, 'store'])->name('messages.store');
        Route::patch('messages/{message}', [MessageController::class, 'update'])->name('messages.update');
        Route::delete('messages/{message}', [MessageController::class, 'destroy'])->name('messages.destroy');

        // Announcements
        Route::post('announcements', [AnnouncementController::class, 'store'])->name('announcements.store');
        Route::patch('announcements/{announcement}', [AnnouncementController::class, 'update'])->name('announcements.update');
        Route::delete('announcements/{announcement}', [AnnouncementController::class, 'destroy'])->name('announcements.destroy');
    });
