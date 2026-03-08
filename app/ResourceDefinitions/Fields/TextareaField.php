<?php

namespace App\ResourceDefinitions\Fields;

class TextareaField extends Field
{
    protected string $type = 'textarea';

    protected ?int $rows = null;

    protected ?int $maxLength = null;

    public function rows(int $rows): static
    {
        $this->rows = $rows;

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

        if ($this->maxLength !== null) {
            $rules[] = "max:{$this->maxLength}";
        }

        return $rules;
    }
}
