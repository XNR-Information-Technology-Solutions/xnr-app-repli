<?php

namespace Database\Factories;

use App\Enums\Priority;
use App\Enums\TaskStatus;
use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Task>
 */
class TaskFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project_id' => Project::factory(),
            'created_by' => User::factory(),
            'assigned_to' => null,
            'title' => fake()->sentence(4),
            'description' => fake()->optional()->paragraph(),
            'status' => fake()->randomElement(TaskStatus::cases()),
            'priority' => fake()->randomElement(Priority::cases()),
            'due_date' => fake()->optional()->dateTimeBetween('now', '+2 months'),
            'sort_order' => fake()->numberBetween(0, 100),
        ];
    }

    public function assigned(User $user): static
    {
        return $this->state(['assigned_to' => $user->id]);
    }

    public function withStatus(TaskStatus $status): static
    {
        return $this->state(['status' => $status]);
    }
}
