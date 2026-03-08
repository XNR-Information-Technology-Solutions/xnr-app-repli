import { Head, useForm } from '@inertiajs/react';
import { Building2, Plus, Search, X } from 'lucide-react';
import { useState } from 'react';
import { index as workspacesIndex, store as storeWorkspace } from '@/actions/App/Http/Controllers/Admin/WorkspaceController';
import { NetworkAnimation, computeBezierPath } from '@/components/network-animation';
import type { NetworkNode } from '@/components/network-animation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { IndexGenerator } from '@/generators/index';
import { SidePanelGenerator } from '@/generators/side-panel';
import AppLayout from '@/layouts/app-layout';

import type { BreadcrumbItem, ResourceIndexProps, SidePanelDefinition } from '@/types';

type ClientOption = { id: number; name: string; slug: string };
type DevOption = { id: number; name: string; email: string };

type Props = ResourceIndexProps & {
    clients: ClientOption[];
    devs: DevOption[];
};

type CreateForm = {
    client_id: number | null;
    name: string;
    dev_ids: number[];
};

const panels: SidePanelDefinition[] = [
    {
        key: 'create',
        title: 'New Workspace',
        description: 'Register a new client or workspace.',
        side: 'right',
        size: 'md',
    },
];

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '#' },
    { title: 'Workspaces', href: workspacesIndex().url },
];

export default function AdminWorkspacesIndex({
    resource,
    data: rows,
    filters,
    sort,
    direction,
    clients,
    devs,
}: Props) {
    const [open, setOpen] = useState(false);
    const [clientSearch, setClientSearch] = useState('');
    const [devSearch, setDevSearch] = useState('');

    const { data, setData, post, processing, reset } = useForm<CreateForm>({
        client_id: null,
        name: '',
        dev_ids: [],
    });

    const selectedClient = clients.find((c) => c.id === data.client_id) ?? null;
    const selectedDevs = devs.filter((d) => data.dev_ids.includes(d.id));

    const filteredClients = clientSearch.length > 0
        ? clients.filter((c) => c.name.toLowerCase().includes(clientSearch.toLowerCase()))
        : [];

    const filteredDevs = devSearch.length > 0
        ? devs.filter(
            (d) =>
                !data.dev_ids.includes(d.id) &&
                (d.name.toLowerCase().includes(devSearch.toLowerCase()) ||
                    d.email.toLowerCase().includes(devSearch.toLowerCase())),
        )
        : [];

    function selectClient(client: ClientOption) {
        setData((prev) => ({
            ...prev,
            client_id: client.id,
            name: `${client.name} Workspace ${new Date().getFullYear()}`,
        }));
        setClientSearch('');
    }

    function clearClient() {
        setData((prev) => ({ ...prev, client_id: null, name: '' }));
        setClientSearch('');
    }

    function addDev(dev: DevOption) {
        setData('dev_ids', [...data.dev_ids, dev.id]);
        setDevSearch('');
    }

    function removeDev(id: number) {
        setData('dev_ids', data.dev_ids.filter((d) => d !== id));
    }

    function submit(e: React.FormEvent) {
        e.preventDefault();
        post(storeWorkspace().url, { onSuccess: () => handleOpenChange(false) });
    }

    function handleOpenChange(value: boolean) {
        if (!value) {
            reset();
            setClientSearch('');
            setDevSearch('');
        }
        setOpen(value);
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Workspaces — Admin" />

            <div className="flex flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Building2 className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-lg font-semibold">Workspaces</h1>
                            <p className="text-sm text-muted-foreground">
                                Register clients and assign devs to each one.
                            </p>
                        </div>
                    </div>

                    <SidePanelGenerator
                        panel={panels[0]}
                        open={open}
                        onOpenChange={handleOpenChange}
                        trigger={
                            <Button size="sm" className="gap-1.5">
                                <Plus className="size-4" />
                                New Workspace
                            </Button>
                        }
                    >
                        <form onSubmit={submit} className="flex flex-col gap-5">

                            <ConnectionAnimation
                                client={selectedClient}
                                devs={selectedDevs}
                                processing={processing}
                            />

                            {/* Client */}
                            <FormSection label="Client" hint="Optional — link to an existing client">
                                {selectedClient ? (
                                    <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-3 py-2">
                                        <div className="flex items-center gap-2">
                                            <Building2 className="size-4 shrink-0 text-muted-foreground" />
                                            <span className="text-sm font-medium">{selectedClient.name}</span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={clearClient}
                                            className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                                        >
                                            <X className="size-3.5" />
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex flex-col gap-1.5">
                                        <div className="relative">
                                            <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                                            <Input
                                                className="pl-8"
                                                placeholder="Search clients..."
                                                value={clientSearch}
                                                onChange={(e) => setClientSearch(e.target.value)}
                                            />
                                        </div>
                                        {filteredClients.length > 0 && (
                                            <div className="flex flex-col divide-y rounded-lg border">
                                                {filteredClients.map((client) => (
                                                    <button
                                                        key={client.id}
                                                        type="button"
                                                        onClick={() => selectClient(client)}
                                                        className="flex items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted/50"
                                                    >
                                                        <Building2 className="size-3.5 shrink-0 text-muted-foreground" />
                                                        {client.name}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        {clientSearch.length > 0 && filteredClients.length === 0 && (
                                            <p className="text-xs text-muted-foreground">No clients found.</p>
                                        )}
                                    </div>
                                )}
                            </FormSection>

                            {/* Devs */}
                            <FormSection label="Assign Devs" hint="Optional — you can add more later">
                                {selectedDevs.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 pb-1">
                                        {selectedDevs.map((dev) => (
                                            <span
                                                key={dev.id}
                                                className="flex items-center gap-1 rounded-full border bg-muted/50 px-2.5 py-1 text-xs font-medium"
                                            >
                                                {dev.name}
                                                <button
                                                    type="button"
                                                    onClick={() => removeDev(dev.id)}
                                                    className="ml-0.5 text-muted-foreground hover:text-foreground"
                                                >
                                                    <X className="size-3" />
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                )}
                                <div className="flex flex-col gap-1.5">
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                                        <Input
                                            className="pl-8"
                                            placeholder="Search devs..."
                                            value={devSearch}
                                            onChange={(e) => setDevSearch(e.target.value)}
                                        />
                                    </div>
                                    {filteredDevs.length > 0 && (
                                        <div className="flex flex-col divide-y rounded-lg border">
                                            {filteredDevs.map((dev) => (
                                                <button
                                                    key={dev.id}
                                                    type="button"
                                                    onClick={() => addDev(dev)}
                                                    className="flex items-center gap-2 px-3 py-2 text-left hover:bg-muted/50"
                                                >
                                                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full border bg-background text-xs font-medium uppercase">
                                                        {dev.name.slice(0, 1)}
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-medium">{dev.name}</p>
                                                        <p className="truncate text-xs text-muted-foreground">{dev.email}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {devSearch.length > 0 && filteredDevs.length === 0 && (
                                        <p className="text-xs text-muted-foreground">No devs found.</p>
                                    )}
                                </div>
                            </FormSection>

                            <div className="flex justify-end gap-2 pt-1">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => handleOpenChange(false)}
                                >
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={processing || !data.client_id || data.dev_ids.length === 0}>
                                    Create Workspace
                                </Button>
                            </div>

                        </form>
                    </SidePanelGenerator>
                </div>

                {/* Table */}
                <IndexGenerator
                    resource={resource}
                    data={rows}
                    activeFilters={filters}
                    sort={sort}
                    direction={direction}
                />
            </div>
        </AppLayout>
    );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function FormSection({
    label,
    hint,
    error,
    children,
}: {
    label: string;
    hint?: string;
    error?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
                <Label>{label}</Label>
                {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
            </div>
            {children}
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}

// ─── Connection animation ─────────────────────────────────────────────────────

// ─── Connection animation ─────────────────────────────────────────────────────

function ConnectionAnimation({
    client,
    devs,
    processing,
}: {
    client: ClientOption | null;
    devs: DevOption[];
    processing: boolean;
}) {
    const hasClient = client !== null;
    const allConnected = hasClient && devs.length > 0;
    const HUB_CX = 152, HUB_CY = 65, HUB_R = 27;
    const DEV_POSITIONS: [number, number][] = [[262, 24], [262, 65], [262, 106]];

    const nodes: NetworkNode[] = [
        {
            id: 'client',
            cx: 44,
            cy: 65,
            r: 20,
            label: hasClient ? client!.name.slice(0, 1).toUpperCase() : '?',
            sublabel: hasClient
                ? (client!.name.length > 9 ? client!.name.slice(0, 9) + '\u2026' : client!.name)
                : undefined,
            sublabelSide: 'below',
            active: hasClient,
            path: 'M64,65 C96,65 118,65 124,65',
            particleDur: 1.5,
        },
        ...[0, 1, 2].map((i): NetworkNode => {
            const dev = devs[i] ?? null;
            const overflow = devs.length > 3 ? devs.length - 3 : 0;
            return {
                id: `dev-${i}`,
                cx: DEV_POSITIONS[i][0],
                cy: DEV_POSITIONS[i][1],
                r: 16,
                label: dev ? dev.name.slice(0, 1).toUpperCase() : '\u00b7',
                active: dev !== null,
                badge: i === 1 && overflow > 0 ? `+${overflow}` : undefined,
                path: computeBezierPath(HUB_CX, HUB_CY, HUB_R, 16, DEV_POSITIONS[i][0], DEV_POSITIONS[i][1]),
                particleDur: 1.2,
                particleDelay: i * 0.18,
            };
        }),
    ];

    return (
        <NetworkAnimation
            width={306}
            height={130}
            hub={{
                cx: HUB_CX,
                cy: HUB_CY,
                r: HUB_R,
                line1: 'WS',
                line2: 'HUB',
                counter: `${(hasClient ? 1 : 0) + Math.min(devs.length, 3)}/4`,
                activeCount: (hasClient ? 1 : 0) + Math.min(devs.length, 3),
            }}
            nodes={nodes}
            nodeR={16}
            svgClassName="h-28 w-full"
            active={allConnected}
            processing={processing}
            footer={{
                left: hasClient ? client!.name : 'No client selected',
                right: devs.length > 0 ? `${devs.length} dev${devs.length > 1 ? 's' : ''} assigned` : 'No devs assigned',
            }}
            idPrefix="conn"
        />
    );
}
