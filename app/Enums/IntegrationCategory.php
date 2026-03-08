<?php

namespace App\Enums;

enum IntegrationCategory: string
{
    case CloudStorage = 'cloud_storage';

    public function label(): string
    {
        return match ($this) {
            self::CloudStorage => 'Cloud Storage',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::CloudStorage => 'External storage providers for file uploads and asset management.',
        };
    }
}
