import type { InertiaLinkProps } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';

export type BreadcrumbItem = {
    title: string;
    href: string;
};

export type NavItem = {
    title: string;
    href: NonNullable<InertiaLinkProps['href']>;
    icon?: LucideIcon | null;
    isActive?: boolean;
    badge?: number;
};

// Serialized nav data shared from the server via Inertia.
export type NavItemData = {
    title: string;
    href: string;
    icon?: string;
};

export type NavGroupData = {
    label: string;
    items: NavItemData[];
};
