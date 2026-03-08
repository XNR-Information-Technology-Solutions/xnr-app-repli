<?php

namespace Database\Factories;

use App\Enums\Integration;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\WorkspaceIntegration>
 */
class WorkspaceIntegrationFactory extends Factory
{
    public function definition(): array
    {
        return [
            'workspace_id' => Workspace::factory(),
            'integration' => Integration::CloudflareR2->value,
            'config' => null,
            'is_active' => true,
        ];
    }

    /**
     * Set the integration to Cloudflare R2 with a configured bucket.
     */
    public function cloudflareR2(string $bucket = 'test-bucket', string $pathPrefix = ''): static
    {
        return $this->state([
            'integration' => Integration::CloudflareR2->value,
            'config' => ['bucket' => $bucket, 'path_prefix' => $pathPrefix],
        ]);
    }

    /**
     * Mark the integration as inactive.
     */
    public function inactive(): static
    {
        return $this->state(['is_active' => false]);
    }
}
