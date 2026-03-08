<?php

namespace App\ResourceDefinitions\Fields;

class TextField extends Field
{
    protected string $type = 'text';

    protected ?int $minLength = null;

    protected ?int $maxLength = null;

    public function minLength(int $minLength): static
    {
        $this->minLength = $minLength;

        return $this;
    }

    public function maxLength(int $maxLength): static
    {
        $this->maxLength = $maxLength;

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return array_merge(parent::toArray(), array_filter([
            'min' => $this->minLength,
            'max' => $this->maxLength,
        ], fn ($value) => $value !== null));
    }

    /**
     * @return array<string>
     */
    public function getValidationRules(): array
    {
        $rules = parent::getValidationRules();
        $rules[] = 'string';

        if ($this->minLength !== null) {
            $rules[] = "min:{$this->minLength}";
        }

        if ($this->maxLength !== null) {
            $rules[] = "max:{$this->maxLength}";
        }

        return $rules;
    }
}
