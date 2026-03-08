<?php

namespace App\ResourceDefinitions\Columns;

class Column
{
    protected string $name;

    protected string $label;

    protected string $type = 'text';

    protected bool $sortable = false;

    protected bool $searchable = false;

    protected bool $filterable = false;

    protected bool $toggleable = true;

    protected bool $visible = true;

    protected string $align = 'left';

    protected ?string $width = null;

    /** @var array<string, string>|null */
    protected ?array $badgeColors = null;

    protected ?string $dateFormat = null;

    protected ?string $prefix = null;

    protected ?string $suffix = null;

    protected ?string $relation = null;

    /** @var array<array{label: string, value: string}>|null */
    protected ?array $filterOptions = null;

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

    public function sortable(bool $sortable = true): static
    {
        $this->sortable = $sortable;

        return $this;
    }

    public function searchable(bool $searchable = true): static
    {
        $this->searchable = $searchable;

        return $this;
    }

    public function filterable(bool $filterable = true): static
    {
        $this->filterable = $filterable;

        return $this;
    }

    public function toggleable(bool $toggleable = true): static
    {
        $this->toggleable = $toggleable;

        return $this;
    }

    public function hidden(): static
    {
        $this->visible = false;

        return $this;
    }

    public function alignCenter(): static
    {
        $this->align = 'center';

        return $this;
    }

    public function alignRight(): static
    {
        $this->align = 'right';

        return $this;
    }

    public function width(string $width): static
    {
        $this->width = $width;

        return $this;
    }

    public function date(?string $format = null): static
    {
        $this->type = 'date';
        $this->dateFormat = $format;

        return $this;
    }

    public function datetime(?string $format = null): static
    {
        $this->type = 'datetime';
        $this->dateFormat = $format;

        return $this;
    }

    public function badge(?array $colors = null): static
    {
        $this->type = 'badge';
        $this->badgeColors = $colors;

        return $this;
    }

    public function currency(?string $prefix = '$'): static
    {
        $this->type = 'currency';
        $this->prefix = $prefix;

        return $this;
    }

    public function boolean(): static
    {
        $this->type = 'boolean';

        return $this;
    }

    public function progress(): static
    {
        $this->type = 'progress';

        return $this;
    }

    public function image(): static
    {
        $this->type = 'image';

        return $this;
    }

    public function relation(string $relation): static
    {
        $this->type = 'relation';
        $this->relation = $relation;

        return $this;
    }

    /**
     * @param  array<array{label: string, value: string}>  $options
     */
    public function filterOptions(array $options): static
    {
        $this->filterOptions = $options;
        $this->filterable = true;

        return $this;
    }

    public function prefix(string $prefix): static
    {
        $this->prefix = $prefix;

        return $this;
    }

    public function suffix(string $suffix): static
    {
        $this->suffix = $suffix;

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
            'sortable' => $this->sortable ?: null,
            'searchable' => $this->searchable ?: null,
            'filterable' => $this->filterable ?: null,
            'toggleable' => $this->toggleable ? null : false,
            'visible' => $this->visible ? null : false,
            'align' => $this->align !== 'left' ? $this->align : null,
            'width' => $this->width,
            'badgeColors' => $this->badgeColors,
            'dateFormat' => $this->dateFormat,
            'prefix' => $this->prefix,
            'suffix' => $this->suffix,
            'relation' => $this->relation,
            'filterOptions' => $this->filterOptions,
        ], fn ($value) => $value !== null);
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function isSearchable(): bool
    {
        return $this->searchable;
    }

    public function isSortable(): bool
    {
        return $this->sortable;
    }

    public function isFilterable(): bool
    {
        return $this->filterable;
    }
}
