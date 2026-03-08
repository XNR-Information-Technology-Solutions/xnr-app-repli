import { Head, router } from '@inertiajs/react';
import { Building2, Check, X } from 'lucide-react';
import { accept as acceptInvitation, decline as declineInvitation } from '@/actions/App/Http/Controllers/InvitationController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem, PendingInvitation } from '@/types';

type Props = {
    invitations: PendingInvitation[];
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Invitations', href: '#' },
];

export default function InvitationsIndex({ invitations }: Props) {
    function accept(invitation: PendingInvitation) {
        router.patch(acceptInvitation(invitation.id).url, {}, { preserveScroll: true });
    }

    function decline(invitation: PendingInvitation) {
        router.patch(declineInvitation(invitation.id).url, {}, { preserveScroll: true });
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Invitations" />

            <div className="flex flex-col gap-6 p-6">
                <div className="flex flex-col gap-1">
                    <h1 className="text-lg font-semibold">Workspace Invitations</h1>
                    <p className="text-sm text-muted-foreground">
                        Accept or decline invitations from workspaces to join.
                    </p>
                </div>

                {invitations.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 rounded-xl border py-16 text-center">
                        <Building2 className="size-10 text-muted-foreground/40" />
                        <p className="text-sm font-medium">No pending invitations</p>
                        <p className="text-xs text-muted-foreground">
                            You will see invitations here when a workspace invites you.
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-3">
                        {invitations.map((invitation) => (
                            <div
                                key={invitation.id}
                                className="flex items-center justify-between gap-4 rounded-xl border bg-card p-4"
                            >
                                {/* Workspace info */}
                                <div className="flex items-center gap-3">
                                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-background text-muted-foreground">
                                        <Building2 className="size-5" />
                                    </span>
                                    <div className="flex flex-col gap-0.5">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium">
                                                {invitation.workspace.name}
                                            </span>
                                            <StatusBadge status={invitation.workspace.status} />
                                        </div>
                                        <span className="text-xs text-muted-foreground">
                                            Invited {invitation.invited_at}
                                        </span>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex shrink-0 items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => decline(invitation)}
                                        className="gap-1.5 text-destructive hover:text-destructive"
                                    >
                                        <X className="size-3.5" />
                                        Decline
                                    </Button>
                                    <Button
                                        size="sm"
                                        onClick={() => accept(invitation)}
                                        className="gap-1.5"
                                    >
                                        <Check className="size-3.5" />
                                        Accept
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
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
