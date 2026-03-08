<?php

namespace Database\Factories;

use App\Models\Meeting;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\MeetingNote>
 */
class MeetingNoteFactory extends Factory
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
            'meeting_id' => null,
            'created_by' => User::factory(),
            'title' => fake()->sentence(3),
            'content' => fake()->paragraphs(3, true),
        ];
    }

    public function forMeeting(Meeting $meeting): static
    {
        return $this->state([
            'workspace_id' => $meeting->workspace_id,
            'meeting_id' => $meeting->id,
        ]);
    }
}
