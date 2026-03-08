<?php

namespace App\ResourceDefinitions;

class Tab
{
    protected string $key;

    protected string $label;

    protected ?string $icon = null;

    protected string|int|null $badge = null;

    public function __construct(string $key)
    {
        $this->key = $key;
        $this->label = str($key)->title()->replace('_', ' ')->toString();
    }

    public static function make(string $key): static
    {
        return new static($key);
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

    public function badge(string|int $badge): static
    {
        $this->badge = $badge;

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return array_filter([
            'key' => $this->key,
            'label' => $this->label,
            'icon' => $this->icon,
            'badge' => $this->badge,
        ], fn ($value) => $value !== null);
    }
}
