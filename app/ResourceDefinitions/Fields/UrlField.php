<?php

namespace App\ResourceDefinitions\Fields;

class UrlField extends Field
{
    protected string $type = 'url';

    /**
     * @return array<string>
     */
    public function getValidationRules(): array
    {
        return array_merge(parent::getValidationRules(), ['url', 'max:255']);
    }
}
