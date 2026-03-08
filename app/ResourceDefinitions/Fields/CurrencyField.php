<?php

namespace App\ResourceDefinitions\Fields;

class CurrencyField extends NumberField
{
    protected string $type = 'currency';

    public function __construct(string $name)
    {
        parent::__construct($name);
        $this->step = 0.01;
        $this->min = 0;
        $this->prefix = '$';
    }
}
