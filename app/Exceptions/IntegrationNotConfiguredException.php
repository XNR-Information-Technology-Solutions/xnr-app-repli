<?php

namespace App\Exceptions;

use App\Enums\Integration;
use RuntimeException;

class IntegrationNotConfiguredException extends RuntimeException
{
    public static function for(Integration $integration): self
    {
        return new self("The {$integration->label()} integration is not configured for this workspace.");
    }
}
