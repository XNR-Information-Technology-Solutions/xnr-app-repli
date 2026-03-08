<?php

namespace Database\Factories;

use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\ProposalTemplate>
 */
class ProposalTemplateFactory extends Factory
{
    public function definition(): array
    {
        return [
            'workspace_id' => Workspace::factory(),
            'created_by' => User::factory(),
            'name' => fake()->words(3, true).' Template',
            'description' => fake()->optional()->sentence(),
            'type' => fake()->randomElement(['proposal', 'contract']),
            'content' => fake()->optional()->paragraphs(3, true),
        ];
    }

    public function proposalType(): static
    {
        return $this->state(['type' => 'proposal']);
    }

    public function contractType(): static
    {
        return $this->state(['type' => 'contract']);
    }
}
