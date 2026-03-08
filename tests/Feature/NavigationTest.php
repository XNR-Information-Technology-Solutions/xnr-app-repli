<?php

use App\Enums\Plugin;
use App\Enums\UserRole;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\User;
use App\Models\Workspace;
use App\Navigation;

test('workspace with no plugins gets only the platform group', function () {
    $workspace = Workspace::factory()->create();

    $nav = Navigation::forWorkspace($workspace);

    expect($nav)->toHaveCount(1);
    expect($nav[0]['label'])->toBe('Platform');
    expect($nav[0]['items'][0]['title'])->toBe('Dashboard');
    expect($nav[0]['items'][0]['icon'])->toBe('layout-grid');
});

test('workspace with plugins gets a plugins group appended', function () {
    $workspace = Workspace::factory()->create();
    $workspace->enablePlugin(Plugin::Crm);
    $workspace->enablePlugin(Plugin::Invoicing);

    $nav = Navigation::forWorkspace($workspace);

    expect($nav)->toHaveCount(2);
    expect($nav[1]['label'])->toBe('Plugins');
    expect($nav[1]['items'])->toHaveCount(2);
});

test('plugin nav items carry the correct icon and label', function () {
    $workspace = Workspace::factory()->create();
    $workspace->enablePlugin(Plugin::Crm);

    $nav = Navigation::forWorkspace($workspace);
    $pluginItem = $nav[1]['items'][0];

    expect($pluginItem['title'])->toBe(Plugin::Crm->label());
    expect($pluginItem['icon'])->toBe(Plugin::Crm->icon());
});

test('nav is shared through inertia for authenticated dev users', function () {
    $workspace = Workspace::factory()->create();
    $workspace->enablePlugin(Plugin::Analytics);

    $user = User::factory()->create(['role' => UserRole::User]);
    $user->workspaces()->attach($workspace);

    $this->actingAs($user)
        ->withSession([SelectWorkspaceController::SESSION_KEY => $workspace->id])
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('nav'));
});

test('nav is empty for superadmin users', function () {
    $superadmin = User::factory()->superadmin()->create();

    $this->actingAs($superadmin)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->where('nav', []));
});
