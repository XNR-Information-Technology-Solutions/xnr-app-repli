<?php

namespace App\Enums;

enum WorkspaceRole: string
{
    case Manager = 'manager';
    case Editor = 'editor';
    case Viewer = 'viewer';

    public function label(): string
    {
        return match ($this) {
            self::Manager => 'Manager',
            self::Editor => 'Editor',
            self::Viewer => 'Viewer',
        };
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $role) => ['value' => $role->value, 'label' => $role->label()],
            self::cases(),
        );
    }

    public function canCreate(): bool
    {
        return in_array($this, [self::Manager, self::Editor], true);
    }

    public function canUpdate(): bool
    {
        return in_array($this, [self::Manager, self::Editor], true);
    }

    public function canDelete(): bool
    {
        return $this === self::Manager;
    }
}
