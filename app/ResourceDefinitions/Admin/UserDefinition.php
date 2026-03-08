<?php

namespace App\ResourceDefinitions\Admin;

use App\ResourceDefinitions\Columns\Column;
use App\ResourceDefinitions\Fields\Field;
use App\ResourceDefinitions\Filter;
use App\ResourceDefinitions\ResourceDefinition;

class UserDefinition extends ResourceDefinition
{
    public function singularLabel(): string
    {
        return 'User';
    }

    public function pluralLabel(): string
    {
        return 'Users';
    }

    /**
     * @return array<Field>
     */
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

            Column::make('email')
                ->label('Email')
                ->searchable()
                ->sortable(),

            Column::make('role')
                ->label('Role')
                ->badge([
                    'user' => 'blue',
                    'superadmin' => 'purple',
                ]),
        ];
    }

    /**
     * @return array<Filter>
     */
    public function filters(): array
    {
        return [
            Filter::make('role')
                ->label('Role')
                ->options([
                    ['label' => 'User',       'value' => 'user'],
                    ['label' => 'Superadmin', 'value' => 'superadmin'],
                ]),
        ];
    }
}
