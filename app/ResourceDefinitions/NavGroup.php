<?php

namespace App\ResourceDefinitions;

class NavGroup
{
    /** @var array<NavItem> */
    protected array $items = [];

    public function __construct(protected string $label) {}

    public static function make(string $label): static
    {
        return new static($label);
    }

    /**
     * @param  array<NavItem>  $items
     */
    public function items(array $items): static
    {
        $this->items = $items;

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'label' => $this->label,
            'items' => array_map(fn (NavItem $item) => $item->toArray(), $this->items),
        ];
    }
}
