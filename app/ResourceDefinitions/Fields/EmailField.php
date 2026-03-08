<?php

namespace App\ResourceDefinitions\Fields;

class EmailField extends Field
{
    protected string $type = 'email';

    /**
     * @return array<string>
     */
    public function getValidationRules(): array
    {
        return array_merge(parent::getValidationRules(), ['email']);
    }
}
