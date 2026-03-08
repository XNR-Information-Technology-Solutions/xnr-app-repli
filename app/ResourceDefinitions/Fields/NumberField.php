<?php

namespace App\ResourceDefinitions\Fields;

class NumberField extends Field
{
    protected string $type = 'number';

    protected ?float $min = null;

    protected ?float $max = null;

    protected ?float $step = null;

    protected ?string $prefix = null;

    protected ?string $suffix = null;

    public function min(float $min): static
    {
        $this->min = $min;

        return $this;
    }

    public function max(float $max): static
    {
        $this->max = $max;

        return $this;
    }

    public function step(float $step): static
    {
        $this->step = $step;

        return $this;
    }

    public function prefix(string $prefix): static
    {
        $this->prefix = $prefix;

        return $this;
    }

    public function suffix(string $suffix): static
    {
        $this->suffix = $suffix;

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return array_merge(parent::toArray(), array_filter([
            'min' => $this->min,
            'max' => $this->max,
            'step' => $this->step,
            'prefix' => $this->prefix,
            'suffix' => $this->suffix,
        ], fn ($value) => $value !== null));
    }

    /**
     * @return array<string>
     */
    public function getValidationRules(): array
    {
        $rules = parent::getValidationRules();
        $rules[] = 'numeric';

        if ($this->min !== null) {
            $rules[] = "min:{$this->min}";
        }

        if ($this->max !== null) {
            $rules[] = "max:{$this->max}";
        }

        return $rules;
    }
}
