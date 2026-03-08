<?php

namespace App\Enums;

enum PortalRole: string
{
    case Editor = 'editor';
    case Viewer = 'viewer';

    public function label(): string
    {
        return match ($this) {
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

    public function isReadOnly(): bool
    {
        return $this === self::Viewer;
    }
}
