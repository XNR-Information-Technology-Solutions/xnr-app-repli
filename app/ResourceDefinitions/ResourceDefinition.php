<?php

namespace App\ResourceDefinitions;

use App\ResourceDefinitions\Columns\Column;
use App\ResourceDefinitions\Fields\Field;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

abstract class ResourceDefinition
{
    /**
     * The resource display name (singular).
     */
    abstract public function singularLabel(): string;

    /**
     * The resource display name (plural).
     */
    abstract public function pluralLabel(): string;

    /**
     * The resource name used in URLs and keys.
     */
    public function name(): string
    {
        return str(class_basename(static::class))
            ->remove('Definition')
            ->kebab()
            ->toString();
    }

    /**
     * Define the fields for forms.
     *
     * @return array<Field>
     */
    abstract public function fields(): array;

    /**
     * Define the columns for the index table.
     *
     * @return array<Column>
     */
    abstract public function columns(): array;

    /**
     * Define tabs for the form/show views.
     *
     * @return array<Tab>
     */
    public function tabs(): array
    {
        return [];
    }

    /**
     * Define side panels for forms and show pages.
     *
     * @return array<SidePanel>
     */
    public function sidePanels(): array
    {
        return [];
    }

    /**
     * Define available actions.
     *
     * @return array<Action>
     */
    public function actions(): array
    {
        return [];
    }

    /**
     * Define available filters.
     *
     * @return array<Filter>
     */
    public function filters(): array
    {
        return [];
    }

    /**
     * Whether the resource supports global search.
     */
    public function searchable(): bool
    {
        return collect($this->columns())
            ->some(fn (Column $column) => $column->isSearchable());
    }

    public static function make(): static
    {
        return new static;
    }

    /**
     * Build the config array for the index page.
     *
     * @return array<string, mixed>
     */
    public function toIndex(): array
    {
        return [
            'name' => $this->name(),
            'singularLabel' => $this->singularLabel(),
            'pluralLabel' => $this->pluralLabel(),
            'columns' => collect($this->columns())->map->toArray()->values()->all(),
            'actions' => collect($this->actions())->map->toArray()->values()->all(),
            'filters' => collect($this->filters())->map->toArray()->values()->all(),
            'searchable' => $this->searchable(),
        ];
    }

    /**
     * Build the config array for the create/edit form.
     *
     * @return array<string, mixed>
     */
    public function toForm(string $mode = 'create'): array
    {
        $fields = collect($this->fields())
            ->filter(function (Field $field) use ($mode) {
                $arr = $field->toArray();
                $visibleOn = $arr['visibleOn'] ?? 'both';

                return $visibleOn === 'both' || $visibleOn === $mode;
            })
            ->map->toArray()
            ->values()
            ->all();

        return [
            'name' => $this->name(),
            'singularLabel' => $this->singularLabel(),
            'pluralLabel' => $this->pluralLabel(),
            'fields' => $fields,
            'tabs' => collect($this->tabs())->map->toArray()->values()->all(),
            'sidePanels' => collect($this->sidePanels())->map->toArray()->values()->all(),
        ];
    }

    /**
     * Build the config array for the show page.
     *
     * @return array<string, mixed>
     */
    public function toShow(): array
    {
        return [
            'name' => $this->name(),
            'singularLabel' => $this->singularLabel(),
            'pluralLabel' => $this->pluralLabel(),
            'fields' => collect($this->fields())->map->toArray()->values()->all(),
            'tabs' => collect($this->tabs())->map->toArray()->values()->all(),
            'sidePanels' => collect($this->sidePanels())->map->toArray()->values()->all(),
            'actions' => collect($this->actions())
                ->filter(fn (Action $action) => ! in_array('bulk', $action->toArray(), true))
                ->map->toArray()
                ->values()
                ->all(),
        ];
    }

    /**
     * Generate validation rules from field definitions.
     *
     * @return array<string, array<string>>
     */
    public function validationRules(string $mode = 'create'): array
    {
        return collect($this->fields())
            ->filter(function (Field $field) use ($mode) {
                $arr = $field->toArray();
                $visibleOn = $arr['visibleOn'] ?? 'both';

                return $visibleOn === 'both' || $visibleOn === $mode;
            })
            ->mapWithKeys(fn (Field $field) => [
                $field->getName() => $field->getValidationRules(),
            ])
            ->all();
    }

    /**
     * Apply search, sort, and filters to a query builder.
     */
    public function applyIndexQuery(Builder $query, Request $request): Builder
    {
        // Search
        if ($request->filled('search')) {
            $searchTerm = $request->string('search')->toString();
            $searchableColumns = collect($this->columns())
                ->filter(fn (Column $column) => $column->isSearchable())
                ->map(fn (Column $column) => $column->getName())
                ->all();

            if (! empty($searchableColumns)) {
                $query->where(function (Builder $q) use ($searchableColumns, $searchTerm) {
                    foreach ($searchableColumns as $column) {
                        $q->orWhere($column, 'like', "%{$searchTerm}%");
                    }
                });
            }
        }

        // Sort
        if ($request->filled('sort')) {
            $direction = $request->input('direction', 'asc');
            $sortColumn = $request->string('sort')->toString();

            $sortableColumns = collect($this->columns())
                ->filter(fn (Column $column) => $column->isSortable())
                ->map(fn (Column $column) => $column->getName())
                ->all();

            if (in_array($sortColumn, $sortableColumns, true)) {
                $query->orderBy($sortColumn, $direction === 'desc' ? 'desc' : 'asc');
            }
        } else {
            $query->latest();
        }

        // Filters
        $filterDefinitions = collect($this->filters());
        foreach ($filterDefinitions as $filter) {
            $filterArr = $filter->toArray();
            $filterName = $filterArr['name'];

            if ($request->filled("filter.{$filterName}")) {
                $value = $request->input("filter.{$filterName}");
                $query->where($filterName, $value);
            }
        }

        return $query;
    }
}
