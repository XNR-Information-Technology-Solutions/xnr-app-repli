import { Head, router } from '@inertiajs/react';
import {
    BarChart3,
    BookOpen,
    CalendarClock,
    Check,
    Clock,
    Cloud,
    Copy,
    ExternalLink,
    FileText,
    FolderOpen,
    LayoutDashboard,
    Link2,
    Link2Off,
    Lock,
    MessageSquare,
    Plug,
    Plus,
    Receipt,
    RefreshCw,
    Settings,
    Trash2,
    Users,
    UsersRound,
    Video,
    Wallet,
    type LucideIcon,
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { index as workspacesIndex, destroy as destroyWorkspace } from '@/actions/App/Http/Controllers/Admin/WorkspaceController';
import {
    store as inviteDev,
    destroy as cancelInvitation,
} from '@/actions/App/Http/Controllers/Admin/WorkspaceInvitationController';
import {
    store as enableTool,
    update as updateTool,
    destroy as disableTool,
} from '@/actions/App/Http/Controllers/Admin/WorkspaceToolController';
import {
    store as enableIntegration,
    update as updateIntegration,
    destroy as disableIntegration,
} from '@/actions/App/Http/Controllers/Admin/WorkspaceIntegrationController';
import {
    generate as generatePortal,
    setExpiry as setPortalExpiry,
    revoke as revokePortal,
} from '@/actions/App/Http/Controllers/Admin/WorkspacePortalController';
import {
    destroy as unassignDev,
    update as updateUserRole,
} from '@/actions/App/Http/Controllers/Admin/WorkspaceUserController';
import { NetworkAnimation, computeBezierPath } from '@/components/network-animation';
import type { NetworkNode } from '@/components/network-animation';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SidePanelGenerator } from '@/generators/side-panel';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem, WorkspaceDetail as WorkspaceDetailType, WorkspaceDev, SidePanelDefinition } from '@/types';
import type { ToolItem, ToolTab } from '@/types/tool';
import type { IntegrationCategory, IntegrationItem } from '@/types/integration';

const panels: SidePanelDefinition[] = [
    {
        key: 'delete',
        title: 'Delete Workspace',
        description: 'This action cannot be undone.',
        side: 'right',
        size: 'sm',
    },
    {
        key: 'invite',
        title: 'Invite Dev',
        description: 'Search by name or email to invite a dev to this workspace.',
        side: 'right',
        size: 'md',
    },
    {
        key: 'configure-tabs',
        title: 'Configure Tabs',
        description: 'Choose which tabs are visible for this tool.',
        side: 'right',
        size: 'sm',
    },
    {
        key: 'configure-integration',
        title: 'Configure Integration',
        description: 'Set the workspace-specific settings for this integration.',
        side: 'right',
        size: 'sm',
    },
];

type Tab = 'team' | 'tools' | 'integrations' | 'portal';

type Props = {
    workspace: WorkspaceDetailType;
    devs: WorkspaceDev[];
    tools: ToolItem[];
    integrations: IntegrationCategory[];
};

export default function AdminWorkspaceShow({ workspace, devs, tools, integrations }: Props) {
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [activeTab, setActiveTab] = useState<Tab>('team');
    const [inviteOpen, setInviteOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [configuringTool, setConfiguringTool] = useState<ToolItem | null>(null);
    const [configureOpen, setConfigureOpen] = useState(false);
    const [selectedTabs, setSelectedTabs] = useState<string[]>([]);
    const [configuringIntegration, setConfiguringIntegration] = useState<IntegrationItem | null>(null);
    const [integrationConfigOpen, setIntegrationConfigOpen] = useState(false);
    const [integrationConfigValues, setIntegrationConfigValues] = useState<Record<string, string>>({});
    const [copied, setCopied] = useState(false);
    // compute the ISO-local string each time the workspace prop updates; this
    // ensures that when the server responds with a new expiry the UI reflects
    // it immediately. The value is used for both the default input and the
    // value that determines whether the "Set" button should be disabled.
    const initialExpiry = useMemo(() => {
        if (!workspace.portal_token_expires_at) return '';
        const d = new Date(workspace.portal_token_expires_at);
        const pad = (n: number) => n.toString().padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }, [workspace.portal_token_expires_at]);

    const [expiryInput, setExpiryInput] = useState(initialExpiry);

    useEffect(() => {
        setExpiryInput(initialExpiry);
    }, [initialExpiry]);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Admin', href: '#' },
        { title: 'Workspaces', href: workspacesIndex().url },
        { title: workspace.name, href: '#' },
    ];

    function sendInvite(dev: WorkspaceDev) {
        router.post(
            inviteDev(workspace.slug).url,
            { user_id: dev.id },
            { preserveScroll: true },
        );
    }

    function cancelInvite(dev: WorkspaceDev) {
        if (dev.invitation_id === null) return;
        router.delete(cancelInvitation({ workspace: workspace.slug, invitation: dev.invitation_id }).url, {
            preserveScroll: true,
        });
    }

    function removeMember(dev: WorkspaceDev) {
        router.delete(unassignDev({ workspace: workspace.slug, user: dev.slug }).url, {
            preserveScroll: true,
        });
    }

    function changeDevRole(dev: WorkspaceDev, role: string) {
        router.put(updateUserRole({ workspace: workspace.slug, user: dev.slug }).url, { role }, { preserveScroll: true });
    }

    function changeToolPortalRole(tool: ToolItem, portalRole: string) {
        router.patch(updateTool({ workspace: workspace.slug, tool: tool.key }).url, { portal_role: portalRole }, { preserveScroll: true });
    }

    function toggleTool(tool: ToolItem) {
        if (tool.enabled) {
            router.delete(disableTool({ workspace: workspace.slug, tool: tool.key }).url, {
                preserveScroll: true,
            });
        } else {
            router.post(
                enableTool(workspace.slug).url,
                { tool: tool.key },
                { preserveScroll: true },
            );
        }
    }

    function openConfigure(e: React.MouseEvent, tool: ToolItem) {
        e.stopPropagation();
        setConfiguringTool(tool);
        setSelectedTabs(tool.tabs.map((t) => t.key));
        setConfigureOpen(true);
    }

    function toggleTab(key: string) {
        setSelectedTabs((prev) =>
            prev.includes(key)
                ? prev.filter((k) => k !== key)
                : [...prev, key],
        );
    }

    function saveTabConfig() {
        if (! configuringTool) return;
        router.patch(
            updateTool({ workspace: workspace.slug, tool: configuringTool.key }).url,
            { tabs: selectedTabs },
            {
                preserveScroll: true,
                onSuccess: () => setConfigureOpen(false),
            },
        );
    }

    function toggleIntegration(item: IntegrationItem) {
        if (item.enabled) {
            router.delete(disableIntegration({ workspace: workspace.slug, integration: item.key }).url, {
                preserveScroll: true,
            });
        } else {
            router.post(
                enableIntegration(workspace.slug).url,
                { integration: item.key },
                { preserveScroll: true },
            );
        }
    }

    function openConfigureIntegration(e: React.MouseEvent, item: IntegrationItem) {
        e.stopPropagation();
        setConfiguringIntegration(item);
        setIntegrationConfigValues(item.config ?? {});
        setIntegrationConfigOpen(true);
    }

    function saveIntegrationConfig() {
        if (! configuringIntegration) return;
        router.patch(
            updateIntegration({ workspace: workspace.slug, integration: configuringIntegration.key }).url,
            { config: integrationConfigValues },
            {
                preserveScroll: true,
                onSuccess: () => setIntegrationConfigOpen(false),
            },
        );
    }

    function deleteWorkspace() {
        router.delete(destroyWorkspace(workspace.slug).url);
    }

    function handleGeneratePortal() {
        router.post(generatePortal(workspace.slug).url, {}, { preserveScroll: true });
    }

    function handleRevokePortal() {
        router.delete(revokePortal(workspace.slug).url, { preserveScroll: true });
    }

    function handleSetExpiry() {
        router.patch(
            setPortalExpiry(workspace.slug).url,
            { expires_at: expiryInput ? new Date(expiryInput).toISOString() : null },
            { preserveScroll: true },
        );
    }

    function copyPortalLink() {
        if (! workspace.portal_url) { return; }
        navigator.clipboard.writeText(workspace.portal_url).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    }

    const assignedCount = devs.filter((d) => d.status === 'assigned').length;
    const pendingCount = devs.filter((d) => d.status === 'pending').length;
    const enabledCount = tools.filter((p) => p.enabled).length;
    const totalIntegrations = integrations.reduce((sum, cat) => sum + cat.integrations.length, 0);
    const enabledIntegrations = integrations.reduce((sum, cat) => sum + cat.integrations.filter((i) => i.enabled).length, 0);

    const activeRelations = devs.filter((d) => d.status !== 'none');
    const searchResults = search.length > 0
        ? devs.filter(
            (d) =>
                d.status === 'none' &&
                (d.name.toLowerCase().includes(search.toLowerCase()) ||
                    d.email.toLowerCase().includes(search.toLowerCase())),
        )
        : [];

    const tabs: { key: Tab; label: string; count?: string }[] = [
        { key: 'team', label: 'Dev Team', count: pendingCount > 0 ? `${assignedCount} + ${pendingCount} pending` : `${assignedCount}` },
        { key: 'tools', label: 'Tools', count: `${enabledCount}/${tools.length}` },
        { key: 'integrations', label: 'Integrations', count: enabledIntegrations > 0 ? `${enabledIntegrations}/${totalIntegrations}` : undefined },
        { key: 'portal', label: 'Client Portal' },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${workspace.name} — Workspace`} />

            <div className="flex flex-col gap-6 p-6">
                {/* Header */}
                <PageHeader
                    backHref={workspacesIndex().url}
                    title={workspace.name}
                    badge={<StatusBadge status={workspace.status} />}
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
                            <p className="text-sm text-muted-foreground">
                                Permanently remove <strong>{workspace.name}</strong> and all dev
                                assignments?
                            </p>
                            <div className="flex flex-col gap-2">
                                <Button variant="destructive" onClick={deleteWorkspace}>
                                    Delete Workspace
                                </Button>
                                <Button variant="outline" onClick={() => setConfirmDelete(false)}>
                                    Cancel
                                </Button>
                            </div>
                        </SidePanelGenerator>
                    }
                />

                {/* Tabs */}
                <div className="flex gap-1 border-b">
                    {tabs.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={cn(
                                'flex items-center gap-1.5 border-b-2 px-3 pb-2 text-sm transition-colors',
                                activeTab === tab.key
                                    ? 'border-foreground text-foreground'
                                    : 'border-transparent text-muted-foreground hover:text-foreground',
                            )}
                        >
                            {tab.label}
                            {tab.count !== undefined && (
                                <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs leading-none">
                                    {tab.count}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                {/* Tab: Team */}
                {activeTab === 'team' && (
                    <>
                        {/* Toolbar */}
                        <div className="flex items-center justify-between">
                            <p className="text-sm text-muted-foreground">
                                {assignedCount} member{assignedCount !== 1 ? 's' : ''}
                                {pendingCount > 0 && `, ${pendingCount} pending`}
                            </p>

                            <SidePanelGenerator
                                panel={panels.find((p) => p.key === 'invite')!}
                                open={inviteOpen}
                                onOpenChange={(o) => {
                                    setInviteOpen(o);
                                    if (!o) setSearch('');
                                }}
                                trigger={
                                    <Button size="sm" variant="outline" className="gap-1.5">
                                        <Plus className="size-4" />
                                        Invite Dev
                                    </Button>
                                }
                            >
                                <Input
                                    placeholder="Search by name or email..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    autoFocus
                                />

                                {search.length === 0 && (
                                    <p className="text-sm text-muted-foreground">Start typing to search for a dev.</p>
                                )}

                                {search.length > 0 && searchResults.length === 0 && (
                                    <p className="text-sm text-muted-foreground">No devs found matching &ldquo;{search}&rdquo;.</p>
                                )}

                                {searchResults.length > 0 && (
                                    <div className="flex flex-col gap-2">
                                        {searchResults.map((dev) => (
                                            <div
                                                key={dev.id}
                                                className="flex items-center justify-between rounded-lg border p-3"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full border bg-background text-sm font-medium uppercase">
                                                        {dev.name.slice(0, 1)}
                                                    </span>
                                                    <div>
                                                        <p className="text-sm font-medium leading-tight">{dev.name}</p>
                                                        <p className="text-xs text-muted-foreground">{dev.email}</p>
                                                    </div>
                                                </div>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-7 shrink-0 px-2 text-xs"
                                                    onClick={() => {
                                                        sendInvite(dev);
                                                        setSearch('');
                                                    }}
                                                >
                                                    Invite
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </SidePanelGenerator>
                        </div>

                        {/* Team list */}
                        {activeRelations.length === 0 ? (
                            <div className="flex flex-col items-center gap-2 rounded-xl border py-10 text-center">
                                <UsersRound className="size-8 text-muted-foreground/50" />
                                <p className="text-sm text-muted-foreground">No devs assigned yet. Use the button above to invite one.</p>
                            </div>
                        ) : (
                            <div className="flex flex-col divide-y divide-border/40 overflow-hidden rounded-xl border">
                                {activeRelations.map((dev) => (
                                    <div key={dev.id} className="flex items-center gap-3 px-4 py-3">
                                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full border bg-background text-sm font-medium uppercase">
                                            {dev.name.slice(0, 1)}
                                        </span>
                                        <div className="flex min-w-0 flex-1 flex-col">
                                            <span className="text-sm font-medium leading-tight">{dev.name}</span>
                                            <span className="truncate text-xs text-muted-foreground">{dev.email}</span>
                                        </div>
                                        {dev.status === 'pending' ? (
                                            <>
                                                <span className="shrink-0 text-xs text-amber-500">Invite sent</span>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => cancelInvite(dev)}
                                                    className="h-7 shrink-0 px-2 text-xs text-muted-foreground hover:text-foreground"
                                                >
                                                    Cancel
                                                </Button>
                                            </>
                                        ) : (
                                            <>
                                                <Select
                                                    value={dev.workspace_role ?? 'viewer'}
                                                    onValueChange={(role) => changeDevRole(dev, role)}
                                                >
                                                    <SelectTrigger className="h-8 w-28 text-xs">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="manager">Manager</SelectItem>
                                                        <SelectItem value="editor">Editor</SelectItem>
                                                        <SelectItem value="viewer">Viewer</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => removeMember(dev)}
                                                    className="h-7 shrink-0 px-2 text-xs text-destructive hover:text-destructive"
                                                >
                                                    Remove
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}

                {/* Tab: Tools */}
                {activeTab === 'tools' && (
                    <>
                        {tools.length === 0 ? (
                            <div className="flex flex-col items-center gap-2 rounded-xl border py-10 text-center">
                                <Plug className="size-8 text-muted-foreground/50" />
                                <p className="text-sm text-muted-foreground">No tools available.</p>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-4">
                                <ToolNetworkAnimation tools={tools} onToggle={toggleTool} />
                                <div className="flex flex-col divide-y divide-border/40 overflow-hidden rounded-xl border">
                                {tools.map((tool) => (
                                    <div
                                        key={tool.key}
                                        className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/30"
                                    >
                                        <span className={cn(
                                            'flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background text-muted-foreground transition-colors',
                                            tool.enabled && 'border-blue-500/40 bg-blue-500/10 text-blue-400',
                                        )}>
                                            <ToolIcon name={tool.icon} />
                                        </span>
                                        <div className="flex min-w-0 flex-1 flex-col">
                                            <span className={cn(
                                                'text-sm font-medium leading-tight',
                                                tool.enabled ? 'text-foreground' : 'text-muted-foreground',
                                            )}>
                                                {tool.label}
                                            </span>
                                            <span className="truncate text-xs text-muted-foreground">
                                                {tool.description}
                                            </span>
                                        </div>
                                        {tool.enabled ? (
                                            <button
                                                type="button"
                                                onClick={(e) => openConfigure(e, tool)}
                                                className="flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                            >
                                                <Settings className="size-3" />
                                                Configure tabs
                                                <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs leading-none">
                                                    {tool.tabs.length}/{tool.available_tabs.length}
                                                </span>
                                            </button>
                                        ) : (
                                            <span className="shrink-0 text-xs text-muted-foreground/40">disabled</span>
                                        )}
                                    </div>
                                ))}
                                </div>
                            </div>
                        )}

                        {/* Configure tabs side panel */}
                        <SidePanelGenerator
                            panel={panels.find((p) => p.key === 'configure-tabs')!}
                            open={configureOpen}
                            onOpenChange={setConfigureOpen}
                        >
                            {configuringTool && (
                                <div className="flex flex-col gap-4">
                                    <div className="flex flex-col gap-3">
                                        {configuringTool.available_tabs.map((tab: ToolTab) => (
                                            <label
                                                key={tab.key}
                                                className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                                            >
                                                <Checkbox
                                                    checked={selectedTabs.includes(tab.key)}
                                                    onCheckedChange={() => toggleTab(tab.key)}
                                                    disabled={
                                                        selectedTabs.includes(tab.key) &&
                                                        selectedTabs.length === 1
                                                    }
                                                />
                                                <span className="text-sm font-medium">{tab.label}</span>
                                            </label>
                                        ))}
                                    </div>
                                    <div className="flex flex-col gap-2 pt-1">
                                        <Button
                                            onClick={saveTabConfig}
                                            disabled={selectedTabs.length === 0}
                                        >
                                            Save
                                        </Button>
                                        <Button variant="outline" onClick={() => setConfigureOpen(false)}>
                                            Cancel
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </SidePanelGenerator>
                    </>
                )}

                {/* Tab: Integrations */}
                {activeTab === 'integrations' && (
                    <>
                        {totalIntegrations === 0 ? (
                            <div className="flex flex-col items-center gap-2 rounded-xl border py-10 text-center">
                                <Cloud className="size-8 text-muted-foreground/50" />
                                <p className="text-sm text-muted-foreground">No integrations available.</p>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-4">
                                <IntegrationNetworkAnimation integrations={integrations} onToggle={toggleIntegration} />

                                {integrations.map((category) => (
                                    <div key={category.key} className="flex flex-col gap-2">
                                        <div className="px-1">
                                            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                {category.label}
                                            </p>
                                        </div>
                                        <div className="flex flex-col divide-y divide-border/40 overflow-hidden rounded-xl border">
                                            {category.integrations.map((item) => (
                                                <div
                                                    key={item.key}
                                                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/30"
                                                >
                                                    <span className={cn(
                                                        'flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background text-muted-foreground transition-colors',
                                                        item.enabled && 'border-blue-500/40 bg-blue-500/10 text-blue-400',
                                                    )}>
                                                        <IntegrationIcon name={item.icon} />
                                                    </span>
                                                    <div className="flex min-w-0 flex-1 flex-col">
                                                        <span className={cn(
                                                            'text-sm font-medium leading-tight',
                                                            item.enabled ? 'text-foreground' : 'text-muted-foreground',
                                                        )}>
                                                            {item.label}
                                                        </span>
                                                        <span className="truncate text-xs text-muted-foreground">
                                                            {item.description}
                                                        </span>
                                                    </div>
                                                    {item.enabled ? (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => openConfigureIntegration(e, item)}
                                                            className="flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                                        >
                                                            <Settings className="size-3" />
                                                            Configure
                                                        </button>
                                                    ) : (
                                                        <span className="shrink-0 text-xs text-muted-foreground/40">disabled</span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Configure integration side panel */}
                        <SidePanelGenerator
                            panel={panels.find((p) => p.key === 'configure-integration')!}
                            open={integrationConfigOpen}
                            onOpenChange={setIntegrationConfigOpen}
                        >
                            {configuringIntegration && (
                                <div className="flex flex-col gap-4">
                                    <div className="flex flex-col gap-3">
                                        {configuringIntegration.config_fields.map((field) => (
                                            <div key={field.key} className="flex flex-col gap-1.5">
                                                <label className="flex items-center gap-1 text-sm font-medium">
                                                    {field.label}
                                                    {field.required && (
                                                        <span className="text-destructive">*</span>
                                                    )}
                                                </label>
                                                <input
                                                    type={field.type}
                                                    value={integrationConfigValues[field.key] ?? ''}
                                                    placeholder={field.placeholder}
                                                    onChange={(e) =>
                                                        setIntegrationConfigValues((prev) => ({
                                                            ...prev,
                                                            [field.key]: e.target.value,
                                                        }))
                                                    }
                                                    className="h-9 rounded-md border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                                />
                                                {field.help && (
                                                    <p className="text-xs text-muted-foreground">{field.help}</p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    <div className="flex flex-col gap-2 pt-1">
                                        <Button onClick={saveIntegrationConfig}>
                                            Save
                                        </Button>
                                        <Button variant="outline" onClick={() => setIntegrationConfigOpen(false)}>
                                            Cancel
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </SidePanelGenerator>
                    </>
                )}

                {/* Tab: Portal */}
                {activeTab === 'portal' && (
                    <div className="flex flex-col gap-8">
                        {/* Portal tool roles */}
                        <div className="flex flex-col gap-4">
                            <div>
                                <h2 className="text-sm font-semibold text-foreground">Permissions</h2>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    Controls what portal clients can do per tool. Editor can create and edit; Viewer is read-only.
                                </p>
                            </div>

                            {tools.filter((p) => p.enabled).length === 0 ? (
                                <div className="flex flex-col items-center gap-2 rounded-xl border py-10 text-center">
                                    <Lock className="size-8 text-muted-foreground/50" />
                                    <p className="text-sm text-muted-foreground">No tools enabled for this workspace.</p>
                                </div>
                            ) : (
                                <div className="flex flex-col divide-y divide-border/40 overflow-hidden rounded-xl border">
                                    {tools.filter((p) => p.enabled).map((tool) => (
                                        <div key={tool.key} className="flex items-center gap-3 px-4 py-3">
                                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-blue-500/10 text-blue-400">
                                                <ToolIcon name={tool.icon} />
                                            </span>
                                            <div className="flex min-w-0 flex-1 flex-col">
                                                <span className="text-sm font-medium leading-tight">{tool.label}</span>
                                                <span className="truncate text-xs text-muted-foreground">Portal access</span>
                                            </div>
                                            <Select value={tool.portal_role} onValueChange={(role) => changeToolPortalRole(tool, role)}>
                                                <SelectTrigger className="w-32 h-8 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="editor">Editor</SelectItem>
                                                    <SelectItem value="viewer">Viewer</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Portal link card */}
                        <div className="rounded-xl border bg-card p-6">
                            <div className="mb-4 flex items-center justify-between">
                                <div>
                                    <h2 className="text-sm font-medium text-foreground">Client Portal</h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Share this link so the client can view their projects and tasks.
                                    </p>
                                </div>
                            </div>

                            {workspace.portal_url ? (
                                <div className="flex flex-col gap-3">
                                    <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
                                        <Link2 className="size-4 shrink-0 text-muted-foreground" />
                                        <span className="flex-1 truncate font-mono text-sm text-muted-foreground">
                                            {workspace.portal_url}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <Button size="sm" variant="outline" onClick={copyPortalLink} className="gap-1.5">
                                            {copied ? <Check className="size-4 text-green-500" /> : <Copy className="size-4" />}
                                            {copied ? 'Copied' : 'Copy link'}
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="gap-1.5"
                                            onClick={() => window.open(workspace.portal_url!, '_blank')}
                                        >
                                            <ExternalLink className="size-4" />
                                            Preview
                                        </Button>
                                        <Button size="sm" variant="outline" onClick={handleGeneratePortal} className="gap-1.5">
                                            <RefreshCw className="size-4" />
                                            Regenerate
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={handleRevokePortal}
                                            className="gap-1.5 text-destructive hover:text-destructive"
                                        >
                                            <Link2Off className="size-4" />
                                            Revoke
                                        </Button>
                                    </div>

                                    {/* Expiry */}
                                    <div className="flex items-center gap-2 border-t pt-3">
                                        <CalendarClock className="size-4 shrink-0 text-muted-foreground" />
                                        <span className="text-xs text-muted-foreground whitespace-nowrap">Expires on</span>
                                        <input
                                            type="datetime-local"
                                            value={expiryInput}
                                            min={(() => { const d = new Date(); const pad = (n: number) => n.toString().padStart(2, '0'); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; })()}
                                            onChange={(e) => setExpiryInput(e.target.value)}
                                            className="h-7 flex-1 rounded-md border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                        />
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={handleSetExpiry}
                                            className="h-7 px-2 text-xs"
                                            disabled={expiryInput === initialExpiry}
                                        >
                                            Set
                                        </Button>
                                        {expiryInput && (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => {
                                                    setExpiryInput('');
                                                    router.patch(setPortalExpiry(workspace.slug).url, { expires_at: null }, { preserveScroll: true });
                                                }}
                                                className="h-7 px-2 text-xs text-muted-foreground"
                                            >
                                                Clear
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <Button size="sm" onClick={handleGeneratePortal} className="gap-1.5">
                                    <Link2 className="size-4" />
                                    Generate portal link
                                </Button>
                            )}
                        </div>
                    </div>
                )}

            </div>
        </AppLayout>
    );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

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

const iconMap: Record<string, LucideIcon> = {
    'bar-chart-3': BarChart3,
    'book-open': BookOpen,
    cloud: Cloud,
    clock: Clock,
    'file-text': FileText,
    'folder-open': FolderOpen,
    'layout-dashboard': LayoutDashboard,
    'message-square': MessageSquare,
    receipt: Receipt,
    users: Users,
    'users-round': UsersRound,
    video: Video,
    wallet: Wallet,
};

function ToolIcon({ name }: { name: string }) {
    const Icon = iconMap[name] ?? Plug;
    return <Icon className="size-4" />;
}

function IntegrationIcon({ name }: { name: string }) {
    const Icon = iconMap[name] ?? Plug;
    return <Icon className="size-4" />;
}

// ─── Integration Network Animation ───────────────────────────────────────────

function IntegrationNetworkAnimation({
    integrations,
    onToggle,
}: {
    integrations: IntegrationCategory[];
    onToggle: (item: IntegrationItem) => void;
}) {
    const allItems = integrations.flatMap((cat) => cat.integrations);
    const W = 640, H = 290;
    const HUB_CX = 320, HUB_CY = 145, HUB_R = 32, NODE_R = 26;

    // Position up to 8 nodes — same layout as ToolNetworkAnimation
    const positions: [number, number][] = [
        [58, 42], [193, 42], [447, 42], [582, 42],
        [58, 248], [193, 248], [447, 248], [582, 248],
    ];

    const enabledCount = allItems.filter((i) => i.enabled).length;
    const nodes: NetworkNode[] = allItems.slice(0, 8).map((item, idx) => ({
        id: item.key,
        cx: positions[idx][0],
        cy: positions[idx][1],
        label: item.label.slice(0, 2).toUpperCase(),
        sublabel: item.label.length > 12 ? item.label.slice(0, 12) + '\u2026' : item.label,
        sublabelSide: (idx < 4 ? 'above' : 'below') as 'above' | 'below',
        active: item.enabled,
        path: computeBezierPath(HUB_CX, HUB_CY, HUB_R, NODE_R, positions[idx][0], positions[idx][1], 22),
        particleDur: 1.5,
        particleDelay: idx * 0.18,
    }));

    return (
        <NetworkAnimation
            width={W}
            height={H}
            hub={{
                cx: HUB_CX,
                cy: HUB_CY,
                r: HUB_R,
                line1: 'WS',
                line2: 'INT',
                counter: `${enabledCount}/${allItems.length}`,
                activeCount: enabledCount,
            }}
            nodes={nodes}
            nodeR={NODE_R}
            svgClassName="h-64 w-full"
            active={enabledCount > 0}
            onNodeClick={(id) => {
                const item = allItems.find((i) => i.key === id);
                if (item) onToggle(item);
            }}
            onHubClick={() => {
                const allEnabled = allItems.every((i) => i.enabled);
                allItems.forEach((i) => {
                    if (allEnabled ? i.enabled : !i.enabled) onToggle(i);
                });
            }}
            footer={{
                left: enabledCount > 0 ? `${enabledCount} integration${enabledCount > 1 ? 's' : ''} active` : 'No integrations active',
                right: allItems.length - enabledCount > 0 ? `${allItems.length - enabledCount} inactive` : 'All active',
            }}
            idPrefix="integrations"
        />
    );
}

// ─── Tool Network Animation ─────────────────────────────────────────────────

function ToolNetworkAnimation({ tools, onToggle }: { tools: ToolItem[]; onToggle: (tool: ToolItem) => void }) {
    const W = 640, H = 290;
    const HUB_CX = 320, HUB_CY = 145, HUB_R = 32, NODE_R = 26;
    const positions: [number, number][] = [
        [58, 42], [193, 42], [447, 42], [582, 42],
        [58, 248], [193, 248], [447, 248], [582, 248],
    ];

    const enabledCount = tools.filter((p) => p.enabled).length;
    const nodes: NetworkNode[] = tools.slice(0, 8).map((tool, i) => ({
        id: tool.key,
        cx: positions[i][0],
        cy: positions[i][1],
        label: tool.label.slice(0, 2).toUpperCase(),
        sublabel: tool.label.length > 12 ? tool.label.slice(0, 12) + '\u2026' : tool.label,
        sublabelSide: (i < 4 ? 'above' : 'below') as 'above' | 'below',
        active: tool.enabled,
        path: computeBezierPath(HUB_CX, HUB_CY, HUB_R, NODE_R, positions[i][0], positions[i][1], 22),
        particleDur: 1.5,
        particleDelay: i * 0.13,
    }));

    return (
        <NetworkAnimation
            width={W}
            height={H}
            hub={{
                cx: HUB_CX,
                cy: HUB_CY,
                r: HUB_R,
                line1: 'WS',
                line2: 'HUB',
                counter: `${enabledCount}/${tools.length}`,
                activeCount: enabledCount,
            }}
            nodes={nodes}
            nodeR={NODE_R}
            svgClassName="h-64 w-full"
            active={enabledCount > 0}
            onNodeClick={(id) => {
                const tool = tools.find((p) => p.key === id);
                if (tool) onToggle(tool);
            }}
            onHubClick={() => {
                const allEnabled = tools.every((p) => p.enabled);
                tools.forEach((p) => {
                    if (allEnabled ? p.enabled : !p.enabled) onToggle(p);
                });
            }}
            footer={{
                left: enabledCount > 0 ? `${enabledCount} tool${enabledCount > 1 ? 's' : ''} active` : 'No tools active',
                right: tools.length - enabledCount > 0 ? `${tools.length - enabledCount} inactive` : 'All active',
            }}
            idPrefix="tools"
        />
    );
}
