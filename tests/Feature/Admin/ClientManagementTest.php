<?php

use App\Enums\UserRole;
use App\Models\Client;
use App\Models\User;

// ─── Access control ───────────────────────────────────────────────────────────

test('guests are redirected from the clients index', function () {
    $this->get(route('admin.clients.index'))->assertRedirect(route('login'));
});

test('non-superadmin users cannot access the clients index', function () {
    $user = User::factory()->create(['role' => UserRole::User]);
    $this->actingAs($user)->get(route('admin.clients.index'))->assertForbidden();
});

// ─── Index ────────────────────────────────────────────────────────────────────

test('superadmin can list clients', function () {
    $superadmin = User::factory()->superadmin()->create();
    Client::factory()->count(3)->create();

    $this->actingAs($superadmin)
        ->get(route('admin.clients.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/clients/index')
            ->has('resource')
            ->has('data.data', 3)
        );
});

// ─── Store ────────────────────────────────────────────────────────────────────

test('superadmin can create a client', function () {
    $superadmin = User::factory()->superadmin()->create();

    $this->actingAs($superadmin)
        ->post(route('admin.clients.store'), [
            'name' => 'Test Corp',
            'email' => 'hello@testcorp.com',
            'industry' => 'Technology',
        ])
        ->assertRedirect(route('admin.clients.index'));

    expect(Client::where('name', 'Test Corp')->exists())->toBeTrue();
});

test('client creation requires a name', function () {
    $superadmin = User::factory()->superadmin()->create();

    $this->actingAs($superadmin)
        ->post(route('admin.clients.store'), ['name' => ''])
        ->assertSessionHasErrors('name');
});

test('a slug is auto-generated when creating a client', function () {
    $superadmin = User::factory()->superadmin()->create();

    $this->actingAs($superadmin)
        ->post(route('admin.clients.store'), ['name' => 'Acme Solutions']);

    expect(Client::where('slug', 'acme-solutions')->exists())->toBeTrue();
});

// ─── Show ─────────────────────────────────────────────────────────────────────

test('superadmin can view client detail', function () {
    $superadmin = User::factory()->superadmin()->create();
    $client = Client::factory()->create();

    $this->actingAs($superadmin)
        ->get(route('admin.clients.show', $client))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/clients/show')
            ->has('client')
        );
});

// ─── Update ───────────────────────────────────────────────────────────────────

test('superadmin can update a client', function () {
    $superadmin = User::factory()->superadmin()->create();
    $client = Client::factory()->create(['name' => 'Old Name']);

    $this->actingAs($superadmin)
        ->patch(route('admin.clients.update', $client), [
            'name' => 'New Name',
            'status' => 'active',
        ])
        ->assertRedirect();

    expect($client->fresh()->name)->toBe('New Name');
});

// ─── Destroy ──────────────────────────────────────────────────────────────────

test('superadmin can delete a client', function () {
    $superadmin = User::factory()->superadmin()->create();
    $client = Client::factory()->create();

    $this->actingAs($superadmin)
        ->delete(route('admin.clients.destroy', $client))
        ->assertRedirect(route('admin.clients.index'));

    expect(Client::find($client->id))->toBeNull();
});
