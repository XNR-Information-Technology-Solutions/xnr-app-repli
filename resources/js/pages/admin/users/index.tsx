import { Head } from '@inertiajs/react';
import { Users } from 'lucide-react';
import { index as usersIndex } from '@/actions/App/Http/Controllers/Admin/UserController';
import { IndexGenerator } from '@/generators/index';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, ResourceIndexProps } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '#' },
    { title: 'Users', href: usersIndex().url },
];

export default function AdminUsersIndex({ resource, data, filters, sort, direction }: ResourceIndexProps) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Users — Admin" />

            <div className="flex flex-col gap-6 p-6">
                <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Users className="size-5" />
                    </div>
                    <div>
                        <h1 className="text-lg font-semibold">User Accounts</h1>
                        <p className="text-sm text-muted-foreground">
                            Manage which plugins each account can access.
                        </p>
                    </div>
                </div>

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
