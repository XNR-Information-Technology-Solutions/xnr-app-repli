import { Head, router } from '@inertiajs/react';
import { Building2, Globe, Mail, MapPin, Phone, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { index as clientsIndex, destroy as destroyClient } from '@/actions/App/Http/Controllers/Admin/ClientController';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SidePanelGenerator } from '@/generators/side-panel';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem, ClientDetail, SidePanelDefinition } from '@/types';

const panels: SidePanelDefinition[] = [
    {
        key: 'delete',
        title: 'Delete Client',
        description: 'This action cannot be undone.',
        side: 'right',
        size: 'sm',
    },
];

type Props = {
    client: ClientDetail;
};

export default function AdminClientShow({ client }: Props) {
    const [confirmDelete, setConfirmDelete] = useState(false);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Admin', href: '#' },
        { title: 'Clients', href: clientsIndex().url },
        { title: client.name, href: '#' },
    ];

    function deleteClient() {
        router.delete(destroyClient(client.slug).url);
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${client.name} \u2014 Client`} />

            <div className="flex flex-col gap-6 p-6">
                {/* Header */}
                <PageHeader
                    backHref={clientsIndex().url}
                    title={client.name}
                    badge={<StatusBadge status={client.status} />}
                    subtitle={client.industry ?? undefined}
                    actions={
                        <SidePanelGenerator
                            panel={panels[0]}
                            open={confirmDelete}
                            onOpenChange={setConfirmDelete}
                            trigger={
                                <Button variant="ghost" size="sm" className="gap-1.5 text-destructive hover:text-destructive">
                                    <Trash2 className="size-4" />
                                    Delete
                                </Button>
                            }
                        >
                            <div className="flex flex-col gap-3">
                                <p className="text-sm text-muted-foreground">
                                    You are about to permanently delete <strong>{client.name}</strong> and all
                                    associated data. This cannot be undone.
                                </p>
                                <Button variant="destructive" onClick={deleteClient}>
                                    Yes, delete client
                                </Button>
                                <Button variant="outline" onClick={() => setConfirmDelete(false)}>
                                    Cancel
                                </Button>
                            </div>
                        </SidePanelGenerator>
                    }
                />

                {/* Details card */}
                <div className="rounded-xl border bg-card p-6">
                    <h2 className="mb-4 text-sm font-medium text-foreground">Contact Details</h2>

                    <div className="flex flex-col gap-3">
                        {client.email && (
                            <ClientDetailItem
                                icon={<Mail className="size-4" />}
                                label={<a href={`mailto:${client.email}`} className="hover:underline">{client.email}</a>}
                            />
                        )}
                        {client.phone && (
                            <ClientDetailItem
                                icon={<Phone className="size-4" />}
                                label={client.phone}
                            />
                        )}
                        {client.website && (
                            <ClientDetailItem
                                icon={<Globe className="size-4" />}
                                label={<a href={client.website} target="_blank" rel="noopener noreferrer" className="hover:underline">{client.website}</a>}
                            />
                        )}
                        {client.address && (
                            <ClientDetailItem
                                icon={<MapPin className="size-4" />}
                                label={client.address}
                            />
                        )}
                        {client.industry && (
                            <ClientDetailItem
                                icon={<Building2 className="size-4" />}
                                label={client.industry}
                            />
                        )}

                        {!client.email && !client.phone && !client.website && !client.address && !client.industry && (
                            <p className="text-sm text-muted-foreground">No contact details on record.</p>
                        )}
                    </div>

                    {client.notes && (
                        <div className="mt-6 border-t pt-4">
                            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Notes</h3>
                            <p className="whitespace-pre-wrap text-sm text-muted-foreground">{client.notes}</p>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}

// \u2500\u2500\u2500 Sub-components \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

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

function ClientDetailItem({
    icon,
    label,
}: {
    icon: React.ReactNode;
    label: React.ReactNode;
}) {
    return (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="shrink-0 text-muted-foreground/70">{icon}</span>
            <span className="truncate">{label}</span>
        </div>
    );
}
