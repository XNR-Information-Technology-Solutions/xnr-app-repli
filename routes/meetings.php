<?php

use App\Http\Controllers\Meetings\ActionItemController;
use App\Http\Controllers\Meetings\MeetingController;
use App\Http\Controllers\Meetings\MeetingNoteController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'workspace'])
    ->prefix('tools/meetings')
    ->name('meetings.')
    ->group(function (): void {
        // Meetings
        Route::post('meetings', [MeetingController::class, 'store'])->name('meetings.store');
        Route::patch('meetings/{meeting}', [MeetingController::class, 'update'])->name('meetings.update');
        Route::delete('meetings/{meeting}', [MeetingController::class, 'destroy'])->name('meetings.destroy');

        // Notes
        Route::post('notes', [MeetingNoteController::class, 'store'])->name('notes.store');
        Route::patch('notes/{note}', [MeetingNoteController::class, 'update'])->name('notes.update');
        Route::delete('notes/{note}', [MeetingNoteController::class, 'destroy'])->name('notes.destroy');

        // Action items
        Route::post('action-items', [ActionItemController::class, 'store'])->name('action-items.store');
        Route::patch('action-items/{actionItem}', [ActionItemController::class, 'update'])->name('action-items.update');
        Route::delete('action-items/{actionItem}', [ActionItemController::class, 'destroy'])->name('action-items.destroy');
    });
