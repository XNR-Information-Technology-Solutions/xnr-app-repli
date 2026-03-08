<?php

namespace Database\Factories;

use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\WorkspaceFile>
 */
class WorkspaceFileFactory extends Factory
{
    public function definition(): array
    {
        $name = fake()->slug(2).'.'.fake()->fileExtension();

        return [
            'workspace_id' => Workspace::factory(),
            'uploaded_by' => User::factory(),
            'name' => $name,
            'original_name' => $name,
            'disk' => 'local',
            'path' => 'files/'.$name,
            'mime_type' => fake()->mimeType(),
            'size' => fake()->numberBetween(1024, 10_485_760),
            'is_shared' => false,
        ];
    }
}
