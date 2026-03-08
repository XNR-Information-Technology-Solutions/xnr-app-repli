<?php

namespace App\ResourceDefinitions;

class SidePanel
{
    protected string $title;

    protected ?string $description = null;

    protected string $side = 'right';

    protected string $size = 'md';

    public function __construct(protected string $key)
    {
        $this->title = str($key)->title()->replace('_', ' ')->toString();
    }

    public static function make(string $key): static
    {
        return new static($key);
    }

    public function title(string $title): static
    {
        $this->title = $title;

        return $this;
    }

    public function description(string $description): static
    {
        $this->description = $description;

        return $this;
    }

    /**
     * Which edge the panel slides in from.
     * Accepted values: left | right | top | bottom
     */
    public function side(string $side): static
    {
        $this->side = $side;

        return $this;
    }

    /**
     * Width of the panel.
     * Accepted values: sm | md | lg
     */
    public function size(string $size): static
    {
        $this->size = $size;

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return array_filter([
            'key' => $this->key,
            'title' => $this->title,
            'description' => $this->description,
            'side' => $this->side,
            'size' => $this->size,
        ], fn ($value) => $value !== null);
    }
}
