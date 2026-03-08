<?php

use App\Http\Controllers\InvitationController;
use App\Http\Controllers\SelectWorkspaceController;
use App\Http\Controllers\ToolController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Features;

// ─── Marketing domain — public landing page ───────────────────────────────────
Route::domain(config('app.domain'))->group(function (): void {
    Route::get('/', function () {
        $scheme = parse_url(config('app.url'), PHP_URL_SCHEME) ?? 'https';

        return Inertia::render('index', [
            'canRegister' => Features::enabled(Features::registration()),
            'canonicalUrl' => $scheme.'://'.config('app.domain').'/',
            'loginUrl' => route('login'),
            'registerUrl' => Features::enabled(Features::registration()) ? route('register') : null,
            'dashboardUrl' => route('dashboard'),
        ]);
    })->name('home');
});

// ─── App subdomain — all authenticated app routes ────────────────────────────
Route::domain(config('app.subdomain'))->group(function (): void {
    Route::get('dashboard', function () {
        return Inertia::render('dashboard');
    })->middleware(['auth', 'verified', 'workspace'])->name('dashboard');

    Route::middleware(['auth', 'verified', 'workspace'])->prefix('tools')->name('tools.')->group(function (): void {
        Route::get('project-management', [ToolController::class, 'projectManagement'])->name('project-management');
        Route::get('meetings', [ToolController::class, 'meetings'])->name('meetings');
        Route::get('invoicing', [ToolController::class, 'invoicing'])->name('invoicing');
        Route::get('time-tracking', [ToolController::class, 'timeTracking'])->name('time-tracking');
        Route::get('file-management', [ToolController::class, 'fileManagement'])->name('file-management');
        Route::get('expenses', [ToolController::class, 'expenses'])->name('expenses');
        Route::get('proposals', [ToolController::class, 'proposals'])->name('proposals');
        Route::get('communication', [ToolController::class, 'communication'])->name('communication');
    });

    // Always-accessible help & knowledge base — no workspace required.
    Route::middleware(['auth', 'verified'])->get('help', function () {
        return Inertia::render('help/knowledge-base');
    })->name('help.index');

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
    require __DIR__.'/time-tracking.php';
    require __DIR__.'/meetings.php';
    require __DIR__.'/expenses.php';
    require __DIR__.'/proposals.php';
    require __DIR__.'/communication.php';
    require __DIR__.'/invoicing.php';
    require __DIR__.'/file-management.php';
});
