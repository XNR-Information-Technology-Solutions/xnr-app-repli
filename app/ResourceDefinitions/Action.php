<?php

namespace App\ResourceDefinitions;

class Action
{
    protected string $name;

    protected string $label;

    protected ?string $icon = null;

    protected string $variant = 'default';

    protected ?string $confirm = null;

    protected ?string $url = null;

    protected string $method = 'post';

    protected bool $bulk = false;

    protected bool $row = true;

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

    public function icon(string $icon): static
    {
        $this->icon = $icon;

        return $this;
    }

    public function variant(string $variant): static
    {
        $this->variant = $variant;

        return $this;
    }

    public function destructive(): static
    {
        $this->variant = 'destructive';

        return $this;
    }

    public function confirm(string $message): static
    {
        $this->confirm = $message;

        return $this;
    }

    public function url(string $url): static
    {
        $this->url = $url;

        return $this;
    }

    public function method(string $method): static
    {
        $this->method = $method;

        return $this;
    }

    public function bulk(bool $bulk = true): static
    {
        $this->bulk = $bulk;

        return $this;
    }

    public function rowAction(bool $row = true): static
    {
        $this->row = $row;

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
            'icon' => $this->icon,
            'variant' => $this->variant !== 'default' ? $this->variant : null,
            'confirm' => $this->confirm,
            'url' => $this->url,
            'method' => $this->method !== 'post' ? $this->method : null,
            'bulk' => $this->bulk ?: null,
            'row' => $this->row ? null : false,
        ], fn ($value) => $value !== null);
    }
}
