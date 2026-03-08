<?php

namespace App\ResourceDefinitions;

class Filter
{
    protected string $name;

    protected string $label;

    protected string $type = 'select';

    /** @var array<array{label: string, value: string}> */
    protected array $options = [];

    public function __construct(string $name)
    {
        $this->name = $name;
        $this->label = str($name)->title()->replace('_', ' ')->toString();
    }

    public static function make(string $name): static
    {
        return new static($name);
    }

    public function label(string $label): static
    {
        $this->label = $label;

        return $this;
    }

    public function type(string $type): static
    {
        $this->type = $type;

        return $this;
    }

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

    public function boolean(): static
    {
        $this->type = 'boolean';

        return $this;
    }

    public function date(): static
    {
        $this->type = 'date';

        return $this;
    }

    public function dateRange(): static
    {
        $this->type = 'daterange';

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return array_filter([
            'name' => $this->name,
            'label' => $this->label,
            'type' => $this->type,
            'options' => ! empty($this->options) ? $this->options : null,
        ], fn ($value) => $value !== null);
    }
}
