<?php

namespace Database\Factories;

use App\Enums\ContractStatus;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Contract>
 */
class ContractFactory extends Factory
{
    public function definition(): array
    {
        return [
            'workspace_id' => Workspace::factory(),
            'created_by' => User::factory(),
            'proposal_id' => null,
            'title' => fake()->sentence(4),
            'description' => fake()->optional()->paragraph(),
            'value' => fake()->randomFloat(2, 500, 50000),
            'currency' => 'USD',
            'status' => fake()->randomElement(ContractStatus::cases()),
            'sent_at' => null,
            'signed_at' => null,
            'expires_at' => fake()->optional()->dateTimeBetween('now', '+1 year'),
        ];
    }

    public function draft(): static
    {
        return $this->state(['status' => ContractStatus::Draft]);
    }

    public function active(): static
    {
        return $this->state([
            'status' => ContractStatus::Active,
            'signed_at' => now()->subWeek(),
        ]);
    }

    public function signed(): static
    {
        return $this->state([
            'status' => ContractStatus::Signed,
            'signed_at' => now(),
        ]);
    }
}
