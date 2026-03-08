<?php

namespace App\ResourceDefinitions\Admin;

use App\ResourceDefinitions\Columns\Column;
use App\ResourceDefinitions\Filter;
use App\ResourceDefinitions\ResourceDefinition;

class ClientDefinition extends ResourceDefinition
{
    public function singularLabel(): string
    {
        return 'Client';
    }

    public function pluralLabel(): string
    {
        return 'Clients';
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

            Column::make('industry')
                ->label('Industry')
                ->sortable(),

            Column::make('status')
                ->label('Status')
                ->badge([
                    'active' => 'green',
                    'inactive' => 'gray',
                ]),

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
