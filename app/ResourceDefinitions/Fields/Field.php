<?php

namespace App\ResourceDefinitions\Fields;

class Field
{
    protected string $name;

    protected string $type = 'text';

    protected string $label;

    protected ?string $placeholder = null;

    protected bool $required = false;

    protected bool $disabled = false;

    protected bool $readonly = false;

    protected ?string $tab = null;

    protected int $span = 1;

    protected ?string $helperText = null;

    protected mixed $defaultValue = null;

    protected string $visibleOn = 'both';

    /** @var array<string> */
    protected array $rules = [];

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

    public function placeholder(string $placeholder): static
    {
        $this->placeholder = $placeholder;

        return $this;
    }

    public function required(bool $required = true): static
    {
        $this->required = $required;

        return $this;
    }

    public function disabled(bool $disabled = true): static
    {
        $this->disabled = $disabled;

        return $this;
    }

    public function readonly(bool $readonly = true): static
    {
        $this->readonly = $readonly;

        return $this;
    }

    public function tab(string $tab): static
    {
        $this->tab = $tab;

        return $this;
    }

    public function span(int $span): static
    {
        $this->span = $span;

        return $this;
    }

    public function helperText(string $helperText): static
    {
        $this->helperText = $helperText;

        return $this;
    }

    public function default(mixed $value): static
    {
        $this->defaultValue = $value;

        return $this;
    }

    public function onlyOnCreate(): static
    {
        $this->visibleOn = 'create';

        return $this;
    }

    public function onlyOnEdit(): static
    {
        $this->visibleOn = 'edit';

        return $this;
    }

    /**
     * @param  array<string>  $rules
     */
    public function rules(array $rules): static
    {
        $this->rules = $rules;

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return array_filter([
            'name' => $this->name,
            'type' => $this->type,
            'label' => $this->label,
            'placeholder' => $this->placeholder,
            'required' => $this->required ?: null,
            'disabled' => $this->disabled ?: null,
            'readonly' => $this->readonly ?: null,
            'tab' => $this->tab,
            'span' => $this->span > 1 ? $this->span : null,
            'helperText' => $this->helperText,
            'defaultValue' => $this->defaultValue,
            'visibleOn' => $this->visibleOn !== 'both' ? $this->visibleOn : null,
            'rules' => ! empty($this->rules) ? $this->rules : null,
        ], fn ($value) => $value !== null);
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function isRequired(): bool
    {
        return $this->required;
    }

    /**
     * @return array<string>
     */
    public function getValidationRules(): array
    {
        $baseRules = $this->required ? ['required'] : ['nullable'];

        return array_merge($baseRules, $this->rules);
    }
}
