<?php

use App\Models\Workspace;
use Illuminate\Support\Str;

test('protected portal routes require a portal session', function () {
    $this->get(route('portal.dashboard'))->assertForbidden();
});

test('entering with a valid token sets the portal session and redirects to dashboard', function () {
    $token = Str::random(48);
    Workspace::factory()->create(['portal_token' => $token]);

    $response = $this->get(route('portal.enter', ['token' => $token]));

    $response->assertRedirect(route('portal.dashboard'));
    $this->assertTrue($response->getSession()->has('portal_workspace_id'));
});

test('entering with an unknown token returns 404', function () {
    $this->get(route('portal.enter', ['token' => 'does-not-exist']))->assertNotFound();
});

test('entering an inactive workspace returns 403', function () {
    $token = Str::random(48);
    Workspace::factory()->inactive()->create(['portal_token' => $token]);

    $this->get(route('portal.enter', ['token' => $token]))->assertForbidden();
});

test('portal dashboard is accessible with a valid session', function () {
    $workspace = Workspace::factory()->create(['portal_token' => Str::random(48)]);

    $this->withSession(['portal_workspace_id' => $workspace->id])
        ->get(route('portal.dashboard'))
        ->assertOk();
});

test('portal dashboard shares client name and nav via inertia', function () {
    $workspace = Workspace::factory()->create(['name' => 'Acme Corp', 'portal_token' => Str::random(48)]);

    $this->withSession(['portal_workspace_id' => $workspace->id])
        ->get(route('portal.dashboard'))
        ->assertInertia(fn ($page) => $page
            ->has('portal_client_name')
            ->has('portal_nav')
        );
});

test('a stale session with a deleted workspace returns 403', function () {
    $this->withSession(['portal_workspace_id' => 99999])
        ->get(route('portal.dashboard'))
        ->assertForbidden();
});

test('leaving the portal clears the session and redirects to the left page', function () {
    $workspace = Workspace::factory()->create(['portal_token' => Str::random(48)]);

    $response = $this->withSession(['portal_workspace_id' => $workspace->id])
        ->delete(route('portal.leave'));

    $response->assertRedirect(route('portal.left'));
    $this->assertFalse($response->getSession()->has('portal_workspace_id'));
});
