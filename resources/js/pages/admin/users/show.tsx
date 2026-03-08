import { Head } from '@inertiajs/react';
import { Building2 } from 'lucide-react';
import { index as usersIndex } from '@/actions/App/Http/Controllers/Admin/UserController';
import { show as workspaceShow } from '@/actions/App/Http/Controllers/Admin/WorkspaceController';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

type MemberSummary = {
    id: number;
    name: string;
    email: string;
    role: string;
};

type WorkspaceSummary = {
    id: number;
    slug: string;
    name: string;
    status: 'active' | 'inactive';
    plugin_count: number;
};

type Props = {
    member: MemberSummary;
    workspaces: WorkspaceSummary[];
};

export default function AdminUserShow({ member, workspaces }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Admin', href: '#' },
        { title: 'Users', href: usersIndex().url },
        { title: member.name, href: '#' },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${member.name} — User`} />

            <div className="flex flex-col gap-6 p-6">
                {/* Header */}
                <PageHeader
                    backHref={usersIndex().url}
                    title={member.name}
                    badge={
                        <Badge variant="outline" className="text-xs capitalize">
                            {member.role}
                        </Badge>
                    }
                    subtitle={member.email}
                    meta={
                        <p className="text-xs text-muted-foreground">
                            Assigned to {workspaces.length}{' '}
                            {workspaces.length === 1 ? 'workspace' : 'workspaces'}
                        </p>
                    }
                />

                {/* Workspace assignments */}
                <div className="flex flex-col gap-3">
                    <h2 className="text-sm font-medium">Workspace Assignments</h2>
                    <p className="text-xs text-muted-foreground">
                        Plugins are configured per workspace. Manage them from the workspace page.
                    </p>

                    {workspaces.length === 0 ? (
                        <div className="flex flex-col items-center gap-2 rounded-xl border py-10 text-center">
                            <Building2 className="size-8 text-muted-foreground/50" />
                            <p className="text-sm text-muted-foreground">
                                Not assigned to any workspace yet.
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {workspaces.map((workspace) => (
                                <a
                                    key={workspace.id}
                                    href={workspaceShow(workspace.slug).url}
                                    className="flex flex-col gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="flex size-9 items-center justify-center rounded-lg border bg-background text-muted-foreground">
                                            <Building2 className="size-4" />
                                        </span>
                                        <StatusBadge status={workspace.status} />
                                    </div>
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-sm font-medium leading-tight">
                                            {workspace.name}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {workspace.plugin_count}{' '}
                                            {workspace.plugin_count === 1 ? 'plugin' : 'plugins'}{' '}
                                            enabled
                                        </span>
                                    </div>
                                </a>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}

function StatusBadge({ status }: { status: 'active' | 'inactive' }) {
    return (
        <Badge
            variant="outline"
            className={cn(
                'text-xs',
                status === 'active'
                    ? 'border-green-500/40 bg-green-500/10 text-green-700 dark:text-green-400'
                    : 'border-muted-foreground/30 text-muted-foreground',
            )}
        >
            {status}
        </Badge>
    );
}
