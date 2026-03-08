<?php

namespace App\Enums;

enum UserRole: string
{
    case Superadmin = 'superadmin';
    case Admin = 'admin';
    case User = 'user';

    public function label(): string
    {
        return match ($this) {
            self::Superadmin => 'Super Admin',
            self::Admin => 'Admin',
            self::User => 'User',
        };
    }

    /**
     * Roles that can access the admin panel.
     *
     * @return list<self>
     */
    public static function adminRoles(): array
    {
        return [self::Superadmin, self::Admin];
    }
}
