import { Head } from '@inertiajs/react';
import { IndexGenerator } from '@/generators/index';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, ResourceIndexProps } from '@/types';

export default function ResourceIndex({ resource, data, filters, sort, direction }: ResourceIndexProps) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: resource.pluralLabel, href: window.location.pathname },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={resource.pluralLabel} />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <IndexGenerator
                    resource={resource}
                    data={data}
                    activeFilters={filters}
                    sort={sort}
                    direction={direction}
                />
            </div>
        </AppLayout>
    );
}
