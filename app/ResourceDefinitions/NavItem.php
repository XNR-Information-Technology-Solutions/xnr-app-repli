<?php

namespace App\ResourceDefinitions;

class NavItem
{
    protected string $href = '#';

    protected ?string $icon = null;

    public function __construct(protected string $title) {}

    public static function make(string $title): static
    {
        return new static($title);
    }

    public function href(string $href): static
    {
        $this->href = $href;

        return $this;
    }

    public function icon(string $icon): static
    {
        $this->icon = $icon;

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return array_filter([
            'title' => $this->title,
            'href' => $this->href,
            'icon' => $this->icon,
        ], fn ($value) => $value !== null);
    }
}
