<?php

namespace Database\Factories;

use App\Enums\ActionItemStatus;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\ActionItem>
 */
class ActionItemFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $status = fake()->randomElement(ActionItemStatus::cases());

        return [
            'workspace_id' => Workspace::factory(),
            'meeting_id' => null,
            'created_by' => User::factory(),
            'assigned_to' => null,
            'title' => fake()->sentence(5),
            'description' => fake()->optional()->sentence(),
            'status' => $status,
            'due_date' => fake()->optional()->dateTimeBetween('now', '+2 months'),
            'completed_at' => $status === ActionItemStatus::Done ? now() : null,
        ];
    }

    public function open(): static
    {
        return $this->state(['status' => ActionItemStatus::Open, 'completed_at' => null]);
    }

    public function done(): static
    {
        return $this->state(['status' => ActionItemStatus::Done, 'completed_at' => now()]);
    }
}
