<?php

namespace App\ResourceDefinitions\Fields;

class ToggleField extends Field
{
    protected string $type = 'toggle';

    /**
     * @return array<string>
     */
    public function getValidationRules(): array
    {
        return ['boolean'];
    }
}
