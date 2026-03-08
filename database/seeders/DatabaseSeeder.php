<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Superadmin — full access to everything, manages plugins per user.
        User::factory()->superadmin()->create([
            'name' => 'Super Admin',
            'email' => 'superadmin@xnr.test',
        ]);

        // Dev account — starts with no plugins; superadmin assigns what they can access.
        User::factory()->create([
            'name' => 'Dev',
            'email' => 'dev@xnr.test',
            'role' => UserRole::User,
        ]);

        $this->call(WorkspaceSeeder::class);
    }
}
