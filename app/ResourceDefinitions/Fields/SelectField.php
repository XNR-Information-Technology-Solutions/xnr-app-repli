<?php

namespace App\ResourceDefinitions\Fields;

class SelectField extends Field
{
    protected string $type = 'select';

    /** @var array<array{label: string, value: string}> */
    protected array $options = [];

    protected bool $multiple = false;

    /**
     * @param  array<string>|array<string, string>|array<array{label: string, value: string}>  $options
     */
    public function options(array $options): static
    {
        $this->options = collect($options)->map(function ($value, $key) {
            if (is_array($value) && isset($value['label'], $value['value'])) {
                return $value;
            }

            if (is_string($key)) {
                return ['label' => $value, 'value' => $key];
            }

            return ['label' => str($value)->title()->toString(), 'value' => $value];
        })->values()->all();

        return $this;
    }

    public function multiple(bool $multiple = true): static
    {
        $this->multiple = $multiple;
        if ($multiple) {
            $this->type = 'multiselect';
        }

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return array_merge(parent::toArray(), [
            'options' => $this->options,
            'multiple' => $this->multiple ?: null,
        ]);
    }

    /**
     * @return array<string>
     */
    public function getValidationRules(): array
    {
        $rules = parent::getValidationRules();

        $validValues = collect($this->options)->pluck('value')->implode(',');

        if ($this->multiple) {
            $rules[] = 'array';
        } else {
            $rules[] = "in:{$validValues}";
        }

        return $rules;
    }
}
