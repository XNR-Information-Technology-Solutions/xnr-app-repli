<?php

namespace App\ResourceDefinitions\Fields;

class PhoneField extends Field
{
    protected string $type = 'tel';

    /**
     * @return array<string>
     */
    public function getValidationRules(): array
    {
        return array_merge(parent::getValidationRules(), ['string', 'max:20']);
    }
}
