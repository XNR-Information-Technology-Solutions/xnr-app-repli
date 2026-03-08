<?php

namespace Database\Seeders;

use App\Models\Client;
use App\Models\User;
use Illuminate\Database\Seeder;

class WorkspaceSeeder extends Seeder
{
    public function run(): void
    {
        // Creating a Client auto-creates its Workspace via the model boot hook.
        $acme = Client::factory()->create(['name' => 'Acme Corp', 'slug' => 'acme-corp']);
        $apex = Client::factory()->create(['name' => 'Apex Solutions', 'slug' => 'apex-solutions']);

        // Assign the dev account to both workspaces.
        $dev = User::where('email', 'dev@xnr.test')->first();

        if ($dev) {
            $acme->workspace->users()->syncWithoutDetaching([$dev->id]);
            $apex->workspace->users()->syncWithoutDetaching([$dev->id]);
        }
    }
}
