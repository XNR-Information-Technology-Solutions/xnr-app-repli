<?php

namespace App\Services;

use App\Enums\Integration;
use App\Exceptions\IntegrationNotConfiguredException;
use App\Models\Workspace;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Support\Facades\Storage;

class IntegrationDiskManager
{
    /**
     * Build and return a filesystem disk for the given workspace integration.
     *
     * Global provider credentials come from config/integrations.php (env vars).
     * Workspace-specific settings (bucket, path prefix) come from the database.
     *
     * @throws IntegrationNotConfiguredException If the integration is not enabled or missing required config.
     */
    public function disk(Workspace $workspace, Integration $integration): Filesystem
    {
        $record = $workspace->integrations()
            ->where('integration', $integration->value)
            ->where('is_active', true)
            ->first();

        if (! $record) {
            throw IntegrationNotConfiguredException::for($integration);
        }

        $config = $record->config ?? [];

        return match ($integration) {
            Integration::CloudflareR2 => $this->buildCloudflareR2Disk($config, $workspace),
        };
    }

    /**
     * Build a Cloudflare R2 disk using the global R2 credentials and the
     * workspace-specific bucket and path prefix.
     *
     * @param  array<string, string>  $config
     */
    private function buildCloudflareR2Disk(array $config, Workspace $workspace): Filesystem
    {
        $bucket = $config['bucket'] ?? null;

        if (empty($bucket)) {
            throw new IntegrationNotConfiguredException('Cloudflare R2 bucket is not configured for this workspace.');
        }

        $root = $config['path_prefix'] ?? $workspace->slug;

        return Storage::build([
            'driver' => 's3',
            'key' => config('integrations.cloudflare_r2.key'),
            'secret' => config('integrations.cloudflare_r2.secret'),
            'endpoint' => config('integrations.cloudflare_r2.endpoint'),
            'region' => config('integrations.cloudflare_r2.region', 'auto'),
            'bucket' => $bucket,
            'root' => ltrim($root, '/'),
            'use_path_style_endpoint' => true,
            'throw' => false,
            'report' => false,
        ]);
    }
}
