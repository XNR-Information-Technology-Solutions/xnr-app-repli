import { Head, router } from '@inertiajs/react';
import { Building2, ChevronRight } from 'lucide-react';
import { store as selectWorkspace } from '@/actions/App/Http/Controllers/SelectWorkspaceController';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type WorkspaceOption = {
    id: number;
    name: string;
    status: 'active' | 'inactive';
};

type Props = {
    workspaces: WorkspaceOption[];
};

export default function SelectWorkspace({ workspaces }: Props) {
    function pick(workspaceId: number) {
        router.post(selectWorkspace().url, { workspace_id: workspaceId });
    }

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
            <Head title="Select Workspace" />

            <div className="w-full max-w-md">
                {/* Header */}
                <div className="mb-8 text-center">
                    <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <Building2 className="size-7" />
                    </div>
                    <h1 className="text-2xl font-semibold tracking-tight">Select a Workspace</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Choose which workspace you want to work on.
                    </p>
                </div>

                {/* Workspace list */}
                {workspaces.length === 0 ? (
                    <div className="rounded-xl border bg-card p-8 text-center">
                        <Building2 className="mx-auto mb-3 size-10 text-muted-foreground/40" />
                        <p className="font-medium">No workspaces assigned</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Ask your admin to assign you to a workspace.
                        </p>
                    </div>
                ) : (
                    <ul className="divide-y rounded-xl border bg-card overflow-hidden">
                        {workspaces.map((workspace) => (
                            <li key={workspace.id}>
                                <button
                                    type="button"
                                    onClick={() => pick(workspace.id)}
                                    className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors hover:bg-muted/50"
                                >
                                    <div className="flex min-w-0 flex-col gap-0.5">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium">{workspace.name}</span>
                                            <Badge
                                                variant="outline"
                                                className={cn(
                                                    'text-xs',
                                                    workspace.status === 'active'
                                                        ? 'border-green-500/40 bg-green-500/10 text-green-700 dark:text-green-400'
                                                        : 'text-muted-foreground',
                                                )}
                                            >
                                                {workspace.status}
                                            </Badge>
                                        </div>
                                    </div>
                                    <ChevronRight className="ml-4 size-4 shrink-0 text-muted-foreground" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
