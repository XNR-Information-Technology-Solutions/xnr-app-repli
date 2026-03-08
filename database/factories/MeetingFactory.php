<?php

namespace Database\Factories;

use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Meeting>
 */
class MeetingFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'workspace_id' => Workspace::factory(),
            'created_by' => User::factory(),
            'title' => fake()->sentence(4),
            'description' => fake()->optional()->paragraph(),
            'scheduled_at' => fake()->dateTimeBetween('-1 month', '+1 month'),
            'duration_minutes' => fake()->optional()->randomElement([30, 45, 60, 90, 120]),
        ];
    }

    public function upcoming(): static
    {
        return $this->state(['scheduled_at' => fake()->dateTimeBetween('now', '+2 weeks')]);
    }

    public function past(): static
    {
        return $this->state(['scheduled_at' => fake()->dateTimeBetween('-2 months', '-1 day')]);
    }
}
