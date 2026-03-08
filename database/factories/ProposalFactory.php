<?php

namespace Database\Factories;

use App\Enums\ProposalStatus;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Proposal>
 */
class ProposalFactory extends Factory
{
    public function definition(): array
    {
        return [
            'workspace_id' => Workspace::factory(),
            'created_by' => User::factory(),
            'title' => fake()->sentence(4),
            'description' => fake()->optional()->paragraph(),
            'value' => fake()->randomFloat(2, 500, 50000),
            'currency' => 'USD',
            'status' => fake()->randomElement(ProposalStatus::cases()),
            'due_date' => fake()->optional()->dateTimeBetween('now', '+3 months'),
            'sent_at' => null,
            'counter_title' => null,
            'counter_description' => null,
            'counter_value' => null,
            'counter_by' => null,
            'counter_at' => null,
        ];
    }

    public function draft(): static
    {
        return $this->state(['status' => ProposalStatus::Draft]);
    }

    public function sent(): static
    {
        return $this->state([
            'status' => ProposalStatus::Sent,
            'sent_at' => now(),
        ]);
    }

    public function counterProposed(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => ProposalStatus::CounterProposed,
            'sent_at' => now()->subDay(),
            'counter_title' => fake()->sentence(4),
            'counter_description' => fake()->paragraph(),
            'counter_value' => fake()->randomFloat(2, 500, 50000),
            'counter_by' => User::factory(),
            'counter_at' => now(),
        ]);
    }

    public function accepted(): static
    {
        return $this->state(['status' => ProposalStatus::Accepted]);
    }
}
