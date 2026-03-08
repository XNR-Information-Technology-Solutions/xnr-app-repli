<?php

use App\Http\Controllers\ProjectManagement\ProjectController;
use App\Http\Controllers\ProjectManagement\TaskCommentController;
use App\Http\Controllers\ProjectManagement\TaskController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'workspace'])
    ->prefix('plugins/project-management')
    ->name('project-management.')
    ->group(function (): void {
        // Projects
        Route::post('projects', [ProjectController::class, 'store'])->name('projects.store');
        Route::patch('projects/{project}', [ProjectController::class, 'update'])->name('projects.update');
        Route::delete('projects/{project}', [ProjectController::class, 'destroy'])->name('projects.destroy');

        // Tasks
        Route::post('tasks', [TaskController::class, 'store'])->name('tasks.store');
        Route::patch('tasks/{task}', [TaskController::class, 'update'])->name('tasks.update');
        Route::delete('tasks/{task}', [TaskController::class, 'destroy'])->name('tasks.destroy');
        Route::post('tasks/reorder', [TaskController::class, 'reorder'])->name('tasks.reorder');

        // Task comments
        Route::post('tasks/{task}/comments', [TaskCommentController::class, 'store'])->name('tasks.comments.store');
        Route::delete('tasks/{task}/comments/{comment}', [TaskCommentController::class, 'destroy'])->name('tasks.comments.destroy');
    });
