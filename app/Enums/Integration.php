<?php

namespace App\Enums;

enum Integration: string
{
    case CloudflareR2 = 'cloudflare_r2';

    public function label(): string
    {
        return match ($this) {
            self::CloudflareR2 => 'Cloudflare R2',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::CloudflareR2 => 'S3-compatible object storage with zero egress fees.',
        };
    }

    public function icon(): string
    {
        return match ($this) {
            self::CloudflareR2 => 'cloud',
        };
    }

    public function category(): IntegrationCategory
    {
        return match ($this) {
            self::CloudflareR2 => IntegrationCategory::CloudStorage,
        };
    }

    /**
     * The filesystem driver used by this integration.
     */
    public function driver(): string
    {
        return match ($this) {
            self::CloudflareR2 => 's3',
        };
    }

    /**
     * Configuration fields the admin must fill in per workspace.
     *
     * @return array<int, array{key: string, label: string, type: string, required: bool, placeholder: string, help: string}>
     */
    public function configFields(): array
    {
        return match ($this) {
            self::CloudflareR2 => [
                [
                    'key' => 'bucket',
                    'label' => 'Bucket Name',
                    'type' => 'text',
                    'required' => true,
                    'placeholder' => 'my-workspace-bucket',
                    'help' => 'The R2 bucket name to use for this workspace.',
                ],
                [
                    'key' => 'path_prefix',
                    'label' => 'Path Prefix',
                    'type' => 'text',
                    'required' => false,
                    'placeholder' => 'workspace-slug',
                    'help' => 'Optional folder prefix inside the bucket. Defaults to the workspace slug if left empty.',
                ],
            ],
        };
    }

    /**
     * Validation rules for the workspace-specific config fields.
     *
     * @return array<string, array<int, string>>
     */
    public function validationRules(): array
    {
        return match ($this) {
            self::CloudflareR2 => [
                'bucket' => ['required', 'string', 'max:63', 'regex:/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/'],
                'path_prefix' => ['nullable', 'string', 'max:255'],
            ],
        };
    }
}
