<?php

namespace App\ResourceDefinitions\Admin;

use App\ResourceDefinitions\Columns\Column;
use App\ResourceDefinitions\Filter;
use App\ResourceDefinitions\ResourceDefinition;

class WorkspaceDefinition extends ResourceDefinition
{
    public function singularLabel(): string
    {
        return 'Workspace';
    }

    public function pluralLabel(): string
    {
        return 'Workspaces';
    }

    public function fields(): array
    {
        return [];
    }

    /**
     * @return array<Column>
     */
    public function columns(): array
    {
        return [
            Column::make('name')
                ->label('Name')
                ->searchable()
                ->sortable(),

            Column::make('status')
                ->label('Status')
                ->badge([
                    'active' => 'green',
                    'inactive' => 'gray',
                ]),

            Column::make('dev_count')
                ->label('Devs')
                ->alignCenter(),
        ];
    }

    /**
     * @return array<Filter>
     */
    public function filters(): array
    {
        return [
            Filter::make('status')
                ->label('Status')
                ->options([
                    ['label' => 'Active',   'value' => 'active'],
                    ['label' => 'Inactive', 'value' => 'inactive'],
                ]),
        ];
    }
}
