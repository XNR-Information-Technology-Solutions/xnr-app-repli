<?php

namespace Database\Factories;

use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\TimeEntry>
 */
class TimeEntryFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $startedAt = fake()->dateTimeBetween('-30 days', 'now');
        $durationSeconds = fake()->numberBetween(300, 28800); // 5 min – 8 h
        $endedAt = (clone $startedAt)->modify("+{$durationSeconds} seconds");

        return [
            'workspace_id' => Workspace::factory(),
            'user_id' => User::factory(),
            'project_id' => null,
            'description' => fake()->optional()->sentence(5),
            'started_at' => $startedAt,
            'ended_at' => $endedAt,
            'duration_seconds' => $durationSeconds,
            'billable' => false,
            'invoiced' => false,
            'date' => $startedAt->format('Y-m-d'),
        ];
    }

    /**
     * Running timer — no end time or duration yet.
     */
    public function running(): static
    {
        return $this->state([
            'ended_at' => null,
            'duration_seconds' => null,
        ]);
    }

    /**
     * Mark this entry as billable.
     */
    public function billable(): static
    {
        return $this->state(['billable' => true]);
    }

    /**
     * Mark this entry as already invoiced.
     */
    public function invoiced(): static
    {
        return $this->state(['billable' => true, 'invoiced' => true]);
    }

    /**
     * Associate the entry with a specific workspace (by id override).
     */
    public function forWorkspace(Workspace $workspace): static
    {
        return $this->state(['workspace_id' => $workspace->id]);
    }

    /**
     * Associate the entry with a specific project.
     */
    public function forProject(Project $project): static
    {
        return $this->state(['project_id' => $project->id]);
    }
}
