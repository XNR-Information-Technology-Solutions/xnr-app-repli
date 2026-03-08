<?php

namespace App\ResourceDefinitions\Fields;

class DateField extends Field
{
    protected string $type = 'date';

    /**
     * @return array<string>
     */
    public function getValidationRules(): array
    {
        return array_merge(parent::getValidationRules(), ['date']);
    }

    public function asDatetime(): static
    {
        $this->type = 'datetime';

        return $this;
    }
}
