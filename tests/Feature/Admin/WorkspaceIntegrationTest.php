<?php

use App\Enums\Integration;
use App\Enums\UserRole;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceIntegration;

// ─── Access control ──────────────────────────────────────────────────────────

test('guests cannot access workspace integration routes', function () {
    $workspace = Workspace::factory()->create();

    $this->post(route('admin.workspaces.integrations.store', $workspace))->assertRedirect(route('login'));
});

test('non-superadmin users cannot manage integrations', function () {
    $user = User::factory()->create(['role' => UserRole::User]);
    $workspace = Workspace::factory()->create();

    $this->actingAs($user)
        ->post(route('admin.workspaces.integrations.store', $workspace), ['integration' => Integration::CloudflareR2->value])
        ->assertForbidden();
});

// ─── Enable integration ───────────────────────────────────────────────────────

test('superadmin can enable an integration for a workspace', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.integrations.store', $workspace), [
            'integration' => Integration::CloudflareR2->value,
        ])
        ->assertRedirect()
        ->assertSessionHas('success', 'Integration enabled.');

    expect($workspace->hasIntegration(Integration::CloudflareR2))->toBeTrue();
});

test('enabling the same integration twice does not create a duplicate row', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();
    $workspace->enableIntegration(Integration::CloudflareR2);

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.integrations.store', $workspace), [
            'integration' => Integration::CloudflareR2->value,
        ]);

    expect($workspace->integrations()->count())->toBe(1);
});

test('enabling an integration with an invalid value is rejected', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();

    $this->actingAs($superadmin)
        ->post(route('admin.workspaces.integrations.store', $workspace), [
            'integration' => 'not_a_valid_integration',
        ])
        ->assertSessionHasErrors('integration');
});

// ─── Update config ────────────────────────────────────────────────────────────

test('superadmin can configure an enabled integration', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();
    $workspace->enableIntegration(Integration::CloudflareR2);

    $this->actingAs($superadmin)
        ->patch(route('admin.workspaces.integrations.update', [$workspace, Integration::CloudflareR2->value]), [
            'config' => ['bucket' => 'my-bucket', 'path_prefix' => 'workspace/'],
        ])
        ->assertRedirect()
        ->assertSessionHas('success', 'Integration saved.');

    $config = $workspace->integrationConfig(Integration::CloudflareR2);
    expect($config['bucket'])->toBe('my-bucket');
    expect($config['path_prefix'])->toBe('workspace/');
});

test('integration config requires a bucket', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();
    $workspace->enableIntegration(Integration::CloudflareR2);

    $this->actingAs($superadmin)
        ->patch(route('admin.workspaces.integrations.update', [$workspace, Integration::CloudflareR2->value]), [
            'config' => ['bucket' => '', 'path_prefix' => ''],
        ])
        ->assertSessionHasErrors('config.bucket');
});

// ─── Disable integration ───────────────────────────────────────────────────────

test('superadmin can disable an integration for a workspace', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();
    $workspace->enableIntegration(Integration::CloudflareR2);

    $this->actingAs($superadmin)
        ->delete(route('admin.workspaces.integrations.destroy', [$workspace, Integration::CloudflareR2->value]))
        ->assertRedirect()
        ->assertSessionHas('success', 'Integration disabled.');

    expect($workspace->hasIntegration(Integration::CloudflareR2))->toBeFalse();
});

// ─── Workspace show includes integrations ─────────────────────────────────────

test('workspace show page includes integrations prop', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();

    $this->actingAs($superadmin)
        ->get(route('admin.workspaces.show', $workspace))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/workspaces/show')
            ->has('integrations')
        );
});

test('workspace show marks an enabled integration as enabled', function () {
    $superadmin = User::factory()->superadmin()->create();
    $workspace = Workspace::factory()->create();
    $workspace->enableIntegration(Integration::CloudflareR2);

    $this->actingAs($superadmin)
        ->get(route('admin.workspaces.show', $workspace))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('integrations.0.integrations.0.enabled', true)
        );
});

// ─── Workspace model helpers ───────────────────────────────────────────────────

test('hasIntegration returns false when not enabled', function () {
    $workspace = Workspace::factory()->create();

    expect($workspace->hasIntegration(Integration::CloudflareR2))->toBeFalse();
});

test('integrationConfig returns empty array when no config is saved', function () {
    $workspace = Workspace::factory()->create();
    $workspace->enableIntegration(Integration::CloudflareR2);

    expect($workspace->integrationConfig(Integration::CloudflareR2))->toBe([]);
});

test('disabling an integration removes it from the database', function () {
    $workspace = Workspace::factory()->create();
    $workspace->enableIntegration(Integration::CloudflareR2);

    $workspace->disableIntegration(Integration::CloudflareR2);

    expect(WorkspaceIntegration::where('workspace_id', $workspace->id)->count())->toBe(0);
});
