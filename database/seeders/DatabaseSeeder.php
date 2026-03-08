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
        // Superadmin — full access to everything, manages tools per user.
        User::factory()->superadmin()->create([
            'name' => 'Super Admin',
            'email' => 'superadmin@xnr.test',
        ]);

        // Dev accounts — start with no tools; superadmin assigns what they can access.
        foreach (range(1, 5) as $i) {
            $words = ['One', 'Two', 'Three', 'Four', 'Five'];
            User::factory()->create([
                'name' => 'Dev '.$words[$i - 1],
                'email' => 'dev'.$i.'@xnr.test',
                'role' => UserRole::User,
            ]);
        }

        // Client accounts — each gets a workspace automatically.
        foreach (range(1, 5) as $i) {
            $words = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon'];
            \App\Models\Client::factory()->create([
                'name' => 'Client '.$words[$i - 1],
                'email' => 'client'.$i.'@xnr.test',
            ]);
        }
    }
}
