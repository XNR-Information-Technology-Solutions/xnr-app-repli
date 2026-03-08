import { Deferred, router, useForm } from '@inertiajs/react';
import { DollarSign, FileText, Loader2, Plus, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import * as ContractController from '@/actions/App/Http/Controllers/Proposals/ContractController';
import * as ProposalController from '@/actions/App/Http/Controllers/Proposals/ProposalController';
import * as ProposalTemplateController from '@/actions/App/Http/Controllers/Proposals/ProposalTemplateController';
import { CreateButton, PermissionProvider, usePermissionContext } from '@/components/permission-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Table } from '@/generators/index/table';
import { SidePanelGenerator } from '@/generators/side-panel';
import ToolLayout from '@/layouts/tool-layout';
import type { ColumnDefinition, PaginatedData, TabDefinition } from '@/types';

// ─── Types ────────────────────────────────────────────────────────────────────

type StatusOption = { value: string; label: string; color: string };

type ProposalRow = {
    id: number;
    title: string;
    description: string | null;
    value: string;
    currency: string;
    status: string;
    due_date: string | null;
    sent_at: string | null;
    counter_title: string | null;
    counter_description: string | null;
    counter_value: string | null;
    counter_at: string | null;
    creator: { id: number; name: string } | null;
};

type ContractRow = {
    id: number;
    title: string;
    description: string | null;
    value: string;
    currency: string;
    status: string;
    proposal_id: number | null;
    proposal: { id: number; title: string } | null;
    sent_at: string | null;
    signed_at: string | null;
    expires_at: string | null;
    creator: { id: number; name: string } | null;
};

type TemplateRow = {
    id: number;
    name: string;
    description: string | null;
    type: string;
    content: string | null;
    creator: { id: number; name: string } | null;
};

type OverviewData = {
    total_proposals: number;
    accepted_proposals: number;
    pending_proposals: number;
    total_contracts: number;
    active_contracts: number;
    total_contract_value: number;
    recent_proposals: Array<{
        id: number;
        title: string;
        value: number;
        currency: string;
        status: string;
        due_date: string | null;
    }>;
};

type Props = {
    tabs: TabDefinition[];
    proposal_statuses: StatusOption[];
    contract_statuses: StatusOption[];
    overview?: OverviewData;
    proposals_list?: ProposalRow[];
    contracts_list?: ContractRow[];
    templates_list?: TemplateRow[];
    readOnly?: boolean;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function colorClass(color: string): string {
    const map: Record<string, string> = {
        gray: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
        yellow: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
        green: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
        red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
        purple: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
        orange: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
        indigo: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
    };
    return map[color] ?? map['gray'];
}

function formatDate(date: string | null): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatCurrency(amount: number | string, currency = 'USD'): string {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(amount));
}

function asPaginatedData<T extends Record<string, unknown>>(rows: T[]): PaginatedData {
    return {
        data: rows,
        current_page: 1,
        last_page: 1,
        per_page: rows.length,
        total: rows.length,
        from: 1,
        to: rows.length,
        links: [],
    } as PaginatedData;
}

function statusLabel(status: string, statuses: StatusOption[]): string {
    return statuses.find((s) => s.value === status)?.label ?? status;
}

function buildBadgeColors(statuses: StatusOption[]): Record<string, string> {
    return Object.fromEntries(statuses.map((s) => [s.label, colorClass(s.color)]));
}

// ─── Shared components ────────────────────────────────────────────────────────

function TableSkeleton() {
    return (
        <div className="flex flex-col gap-2">
            {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
            ))}
        </div>
    );
}

function StatCard({ label, value, icon }: { label: string; value: number | string; icon: React.ReactNode }) {
    return (
        <Card className="gap-3 py-4">
            <CardHeader className="flex-row items-center justify-between gap-2 px-4 pb-0">
                <span className="text-muted-foreground text-sm">{label}</span>
                <span className="text-muted-foreground">{icon}</span>
            </CardHeader>
            <CardContent className="px-4 pb-0">
                <span className="text-2xl font-semibold">{value}</span>
            </CardContent>
        </Card>
    );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

function OverviewTab({
    overview,
    proposalStatuses,
}: {
    overview: OverviewData | undefined;
    proposalStatuses: StatusOption[];
}) {
    return (
        <Deferred
            data="overview"
            fallback={
                <div className="flex flex-col gap-4">
                    <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
                        {[...Array(6)].map((_, i) => (
                            <Skeleton key={i} className="h-24 rounded-xl" />
                        ))}
                    </div>
                    <Skeleton className="h-64 rounded-xl" />
                </div>
            }
        >
            {overview && (
                <div className="flex flex-col gap-6">
                    <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
                        <StatCard label="Total Proposals" value={overview.total_proposals} icon={<FileText className="size-4" />} />
                        <StatCard label="Accepted" value={overview.accepted_proposals} icon={<TrendingUp className="size-4" />} />
                        <StatCard label="Pending" value={overview.pending_proposals} icon={<TrendingUp className="size-4" />} />
                        <StatCard label="Total Contracts" value={overview.total_contracts} icon={<FileText className="size-4" />} />
                        <StatCard label="Active Contracts" value={overview.active_contracts} icon={<TrendingUp className="size-4" />} />
                        <StatCard
                            label="Contract Value"
                            value={formatCurrency(overview.total_contract_value)}
                            icon={<DollarSign className="size-4" />}
                        />
                    </div>
                    <div>
                        <h3 className="mb-3 text-sm font-medium">Recent Proposals</h3>
                        {overview.recent_proposals.length === 0 ? (
                            <p className="text-muted-foreground text-sm">No proposals yet.</p>
                        ) : (
                            <Table
                                columns={[
                                    { name: 'title', label: 'Title', type: 'text' },
                                    { name: 'value', label: 'Value', type: 'text' },
                                    { name: 'status', label: 'Status', type: 'badge', badgeColors: buildBadgeColors(proposalStatuses) },
                                    { name: 'due_date', label: 'Due Date', type: 'text' },
                                ]}
                                data={asPaginatedData(
                                    overview.recent_proposals.map((p) => ({
                                        id: p.id,
                                        title: p.title,
                                        value: formatCurrency(p.value, p.currency),
                                        status: statusLabel(p.status, proposalStatuses),
                                        due_date: formatDate(p.due_date),
                                    })),
                                )}
                                selectedIds={[]}
                            />
                        )}
                    </div>
                </div>
            )}
        </Deferred>
    );
}

// ─── Proposal Form ────────────────────────────────────────────────────────────

const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'];

function ProposalForm({
    open,
    onClose,
    proposal,
    proposalStatuses,
    templatesList,
}: {
    open: boolean;
    onClose: () => void;
    proposal: ProposalRow | null;
    proposalStatuses: StatusOption[];
    templatesList: TemplateRow[];
}) {
    const isEdit = proposal !== null;
    const form = useForm({
        title: proposal?.title ?? '',
        description: proposal?.description ?? '',
        value: proposal?.value ?? '',
        currency: proposal?.currency ?? 'USD',
        status: proposal?.status ?? 'draft',
        due_date: proposal?.due_date ?? '',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (isEdit) {
            form.patch(ProposalController.update(proposal!.id).url, { onSuccess: onClose });
        } else {
            form.post(ProposalController.store().url, { onSuccess: onClose });
        }
    }

    const proposalTemplates = templatesList.filter((t) => t.type === 'proposal');

    function applyTemplate(templateId: string) {
        const tpl = proposalTemplates.find((t) => String(t.id) === templateId);
        if (!tpl) return;
        form.setData({
            ...form.data,
            title: form.data.title || tpl.name,
            description: tpl.content ?? tpl.description ?? '',
        });
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'proposal-form', title: isEdit ? 'Edit Proposal' : 'New Proposal', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {!isEdit && proposalTemplates.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                        <Label>Load from template</Label>
                        <Select onValueChange={applyTemplate}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a template..." />
                            </SelectTrigger>
                            <SelectContent>
                                {proposalTemplates.map((t) => (
                                    <SelectItem key={t.id} value={String(t.id)}>
                                        {t.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="proposal-title">Title</Label>
                    <Input
                        id="proposal-title"
                        value={form.data.title}
                        onChange={(e) => form.setData('title', e.target.value)}
                        required
                    />
                    {form.errors.title && <p className="text-destructive text-xs">{form.errors.title}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="proposal-desc">Description</Label>
                    <Textarea
                        id="proposal-desc"
                        rows={3}
                        value={form.data.description}
                        onChange={(e) => form.setData('description', e.target.value)}
                    />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="proposal-value">Value</Label>
                        <Input
                            id="proposal-value"
                            type="number"
                            step="0.01"
                            min="0"
                            value={form.data.value}
                            onChange={(e) => form.setData('value', e.target.value)}
                        />
                        {form.errors.value && <p className="text-destructive text-xs">{form.errors.value}</p>}
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Currency</Label>
                        <Select value={form.data.currency} onValueChange={(v) => form.setData('currency', v)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {CURRENCIES.map((c) => (
                                    <SelectItem key={c} value={c}>
                                        {c}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                        <Label>Status</Label>
                        <Select value={form.data.status} onValueChange={(v) => form.setData('status', v)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {proposalStatuses.map((s) => (
                                    <SelectItem key={s.value} value={s.value}>
                                        {s.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="proposal-due">Due Date</Label>
                        <Input
                            id="proposal-due"
                            type="date"
                            value={form.data.due_date}
                            onChange={(e) => form.setData('due_date', e.target.value)}
                        />
                    </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        {isEdit ? 'Save Changes' : 'Create Proposal'}
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Counter-Propose Panel ────────────────────────────────────────────────────

function CounterProposePanel({
    open,
    onClose,
    proposal,
}: {
    open: boolean;
    onClose: () => void;
    proposal: ProposalRow | null;
}) {
    const form = useForm({
        counter_title: proposal?.counter_title ?? proposal?.title ?? '',
        counter_description: proposal?.counter_description ?? proposal?.description ?? '',
        counter_value: proposal?.counter_value ?? proposal?.value ?? '',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!proposal) return;
        form.patch(ProposalController.counterPropose(proposal.id).url, { onSuccess: onClose });
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'counter-propose', title: 'Counter Proposal', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            {proposal && (
                <div className="flex flex-col gap-4">
                    <div className="rounded-lg border p-3 text-sm">
                        <p className="text-muted-foreground mb-1 text-xs font-medium uppercase tracking-wide">Original</p>
                        <p className="font-medium">{proposal.title}</p>
                        {proposal.description && <p className="text-muted-foreground mt-0.5 text-xs">{proposal.description}</p>}
                        <p className="mt-1 font-semibold">{formatCurrency(proposal.value, proposal.currency)}</p>
                    </div>
                    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="counter-title">Counter Title</Label>
                            <Input
                                id="counter-title"
                                value={form.data.counter_title}
                                onChange={(e) => form.setData('counter_title', e.target.value)}
                                required
                            />
                            {form.errors.counter_title && <p className="text-destructive text-xs">{form.errors.counter_title}</p>}
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="counter-desc">Counter Description</Label>
                            <Textarea
                                id="counter-desc"
                                rows={3}
                                value={form.data.counter_description}
                                onChange={(e) => form.setData('counter_description', e.target.value)}
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="counter-value">Counter Value</Label>
                            <Input
                                id="counter-value"
                                type="number"
                                step="0.01"
                                min="0"
                                value={form.data.counter_value}
                                onChange={(e) => form.setData('counter_value', e.target.value)}
                            />
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                                Submit Counter Proposal
                            </Button>
                        </div>
                    </form>
                </div>
            )}
        </SidePanelGenerator>
    );
}

// ─── Proposals Tab ────────────────────────────────────────────────────────────

function ProposalsTab({
    proposals_list,
    proposalStatuses,
    templates_list,
}: {
    proposals_list: ProposalRow[] | undefined;
    proposalStatuses: StatusOption[];
    templates_list: TemplateRow[] | undefined;
}) {
    const { canCreate, canUpdate, canDelete } = usePermissionContext();
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<ProposalRow | null>(null);
    const [counterOpen, setCounterOpen] = useState(false);
    const [counterTarget, setCounterTarget] = useState<ProposalRow | null>(null);

    function openNew() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(proposal: ProposalRow) {
        setEditing(proposal);
        setFormOpen(true);
    }

    function openCounter(proposal: ProposalRow) {
        setCounterTarget(proposal);
        setCounterOpen(true);
    }

    function handleDelete(proposal: ProposalRow) {
        if (!confirm(`Delete proposal "${proposal.title}"?`)) return;
        router.delete(ProposalController.destroy(proposal.id).url);
    }

    function handleAccept(proposal: ProposalRow) {
        if (!confirm(`Accept proposal "${proposal.title}"?`)) return;
        router.patch(ProposalController.accept(proposal.id).url);
    }

    function handleReject(proposal: ProposalRow) {
        if (!confirm(`Reject proposal "${proposal.title}"?`)) return;
        router.patch(ProposalController.reject(proposal.id).url);
    }

    const canCounter = (p: ProposalRow) => canUpdate && (p.status === 'sent' || p.status === 'counter_proposed');
    const canAcceptReject = (p: ProposalRow) => canUpdate && (p.status === 'sent' || p.status === 'counter_proposed');

    const columns: ColumnDefinition[] = [
        { name: 'title', label: 'Title', type: 'text' },
        { name: 'value', label: 'Value', type: 'text' },
        { name: 'status', label: 'Status', type: 'badge', badgeColors: buildBadgeColors(proposalStatuses) },
        { name: 'due_date', label: 'Due Date', type: 'text' },
        ...(canUpdate || canDelete ? [{ name: '_actions', label: '', type: 'row_actions' as const, align: 'right' as const, width: '100px' }] : []),
    ];

    return (
        <Deferred data="proposals_list" fallback={<TableSkeleton />}>
            {proposals_list && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-sm">
                            {proposals_list.length} proposal{proposals_list.length !== 1 ? 's' : ''}
                        </p>
                        <CreateButton size="sm" onClick={openNew}>
                            <Plus className="mr-1.5 size-4" />
                            New Proposal
                        </CreateButton>
                    </div>
                    {proposals_list.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No proposals yet.</p>
                    ) : (
                        <Table
                            columns={columns}
                            data={asPaginatedData(
                                proposals_list.map((p) => ({
                                    id: p.id,
                                    title: p.title,
                                    value: formatCurrency(p.value, p.currency),
                                    status: statusLabel(p.status, proposalStatuses),
                                    due_date: formatDate(p.due_date),
                                    _actions: true,
                                    _onEdit: canUpdate ? () => openEdit(p) : undefined,
                                    _onDelete: canDelete ? () => handleDelete(p) : undefined,
                                    _extraActions: [
                                        ...(canCounter(p)
                                            ? [{ label: 'Counter Propose', onClick: () => openCounter(p) }]
                                            : []),
                                        ...(canAcceptReject(p)
                                            ? [
                                                  { label: 'Accept', onClick: () => handleAccept(p) },
                                                  { label: 'Reject', onClick: () => handleReject(p) },
                                              ]
                                            : []),
                                    ],
                                })),
                            )}
                            selectedIds={[]}
                        />
                    )}
                    <ProposalForm
                        key={editing?.id ?? 'new'}
                        open={(canCreate || canUpdate) && formOpen}
                        onClose={() => setFormOpen(false)}
                        proposal={editing}
                        proposalStatuses={proposalStatuses}
                        templatesList={templates_list ?? []}
                    />
                    <CounterProposePanel
                        key={counterTarget?.id ?? 'counter'}
                        open={counterOpen}
                        onClose={() => setCounterOpen(false)}
                        proposal={counterTarget}
                    />
                </div>
            )}
        </Deferred>
    );
}

// ─── Contract Form ────────────────────────────────────────────────────────────

function ContractForm({
    open,
    onClose,
    contract,
    contractStatuses,
    proposals,
}: {
    open: boolean;
    onClose: () => void;
    contract: ContractRow | null;
    contractStatuses: StatusOption[];
    proposals: ProposalRow[];
}) {
    const isEdit = contract !== null;
    const form = useForm({
        title: contract?.title ?? '',
        description: contract?.description ?? '',
        value: contract?.value ?? '',
        currency: contract?.currency ?? 'USD',
        status: contract?.status ?? 'draft',
        proposal_id: contract?.proposal_id ? String(contract.proposal_id) : '',
        expires_at: contract?.expires_at ?? '',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (isEdit) {
            form.patch(ContractController.update(contract!.id).url, { onSuccess: onClose });
        } else {
            form.post(ContractController.store().url, { onSuccess: onClose });
        }
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'contract-form', title: isEdit ? 'Edit Contract' : 'New Contract', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="contract-title">Title</Label>
                    <Input
                        id="contract-title"
                        value={form.data.title}
                        onChange={(e) => form.setData('title', e.target.value)}
                        required
                    />
                    {form.errors.title && <p className="text-destructive text-xs">{form.errors.title}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="contract-desc">Description</Label>
                    <Textarea
                        id="contract-desc"
                        rows={3}
                        value={form.data.description}
                        onChange={(e) => form.setData('description', e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label>Linked Proposal</Label>
                    <Select value={form.data.proposal_id} onValueChange={(v) => form.setData('proposal_id', v)}>
                        <SelectTrigger>
                            <SelectValue placeholder="None" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="">None</SelectItem>
                            {proposals.map((p) => (
                                <SelectItem key={p.id} value={String(p.id)}>
                                    {p.title}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="contract-value">Value</Label>
                        <Input
                            id="contract-value"
                            type="number"
                            step="0.01"
                            min="0"
                            value={form.data.value}
                            onChange={(e) => form.setData('value', e.target.value)}
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Currency</Label>
                        <Select value={form.data.currency} onValueChange={(v) => form.setData('currency', v)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {CURRENCIES.map((c) => (
                                    <SelectItem key={c} value={c}>
                                        {c}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                        <Label>Status</Label>
                        <Select value={form.data.status} onValueChange={(v) => form.setData('status', v)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {contractStatuses.map((s) => (
                                    <SelectItem key={s.value} value={s.value}>
                                        {s.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="contract-expires">Expires At</Label>
                        <Input
                            id="contract-expires"
                            type="date"
                            value={form.data.expires_at}
                            onChange={(e) => form.setData('expires_at', e.target.value)}
                        />
                    </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        {isEdit ? 'Save Changes' : 'Create Contract'}
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Contracts Tab ────────────────────────────────────────────────────────────

function ContractsTab({
    contracts_list,
    contractStatuses,
    proposals_list,
}: {
    contracts_list: ContractRow[] | undefined;
    contractStatuses: StatusOption[];
    proposals_list: ProposalRow[] | undefined;
}) {
    const { canCreate, canUpdate, canDelete } = usePermissionContext();
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<ContractRow | null>(null);

    function openNew() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(contract: ContractRow) {
        setEditing(contract);
        setFormOpen(true);
    }

    function handleDelete(contract: ContractRow) {
        if (!confirm(`Delete contract "${contract.title}"?`)) return;
        router.delete(ContractController.destroy(contract.id).url);
    }

    const columns: ColumnDefinition[] = [
        { name: 'title', label: 'Title', type: 'text' },
        { name: 'value', label: 'Value', type: 'text' },
        { name: 'status', label: 'Status', type: 'badge', badgeColors: buildBadgeColors(contractStatuses) },
        { name: 'proposal', label: 'Proposal', type: 'text' },
        { name: 'expires_at', label: 'Expires', type: 'text' },
        ...(canUpdate || canDelete ? [{ name: '_actions', label: '', type: 'row_actions' as const, align: 'right' as const, width: '80px' }] : []),
    ];

    return (
        <Deferred data="contracts_list" fallback={<TableSkeleton />}>
            {contracts_list && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-sm">
                            {contracts_list.length} contract{contracts_list.length !== 1 ? 's' : ''}
                        </p>
                        <CreateButton size="sm" onClick={openNew}>
                            <Plus className="mr-1.5 size-4" />
                            New Contract
                        </CreateButton>
                    </div>
                    {contracts_list.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No contracts yet.</p>
                    ) : (
                        <Table
                            columns={columns}
                            data={asPaginatedData(
                                contracts_list.map((c) => ({
                                    id: c.id,
                                    title: c.title,
                                    value: formatCurrency(c.value, c.currency),
                                    status: statusLabel(c.status, contractStatuses),
                                    proposal: c.proposal?.title ?? '—',
                                    expires_at: formatDate(c.expires_at),
                                    _actions: true,
                                    _onEdit: canUpdate ? () => openEdit(c) : undefined,
                                    _onDelete: canDelete ? () => handleDelete(c) : undefined,
                                })),
                            )}
                            selectedIds={[]}
                        />
                    )}
                    <ContractForm
                        key={editing?.id ?? 'new'}
                        open={(canCreate || canUpdate) && formOpen}
                        onClose={() => setFormOpen(false)}
                        contract={editing}
                        contractStatuses={contractStatuses}
                        proposals={proposals_list ?? []}
                    />
                </div>
            )}
        </Deferred>
    );
}

// ─── Template Form ────────────────────────────────────────────────────────────

function TemplateForm({
    open,
    onClose,
    template,
}: {
    open: boolean;
    onClose: () => void;
    template: TemplateRow | null;
}) {
    const isEdit = template !== null;
    const form = useForm({
        name: template?.name ?? '',
        description: template?.description ?? '',
        type: template?.type ?? 'proposal',
        content: template?.content ?? '',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (isEdit) {
            form.patch(ProposalTemplateController.update(template!.id).url, { onSuccess: onClose });
        } else {
            form.post(ProposalTemplateController.store().url, { onSuccess: onClose });
        }
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'template-form', title: isEdit ? 'Edit Template' : 'New Template', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="template-name">Name</Label>
                    <Input
                        id="template-name"
                        value={form.data.name}
                        onChange={(e) => form.setData('name', e.target.value)}
                        required
                    />
                    {form.errors.name && <p className="text-destructive text-xs">{form.errors.name}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="template-desc">Description</Label>
                    <Input
                        id="template-desc"
                        value={form.data.description}
                        onChange={(e) => form.setData('description', e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label>Type</Label>
                    <Select value={form.data.type} onValueChange={(v) => form.setData('type', v)}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="proposal">Proposal</SelectItem>
                            <SelectItem value="contract">Contract</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="template-content">Content</Label>
                    <Textarea
                        id="template-content"
                        rows={8}
                        value={form.data.content}
                        onChange={(e) => form.setData('content', e.target.value)}
                        placeholder="Enter template content..."
                    />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        {isEdit ? 'Save Changes' : 'Create Template'}
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Templates Tab ────────────────────────────────────────────────────────────

function TemplatesTab({ templates_list }: { templates_list: TemplateRow[] | undefined }) {
    const { canCreate, canUpdate, canDelete } = usePermissionContext();
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<TemplateRow | null>(null);

    function openNew() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(template: TemplateRow) {
        setEditing(template);
        setFormOpen(true);
    }

    function handleDelete(template: TemplateRow) {
        if (!confirm(`Delete template "${template.name}"?`)) return;
        router.delete(ProposalTemplateController.destroy(template.id).url);
    }

    const columns: ColumnDefinition[] = [
        { name: 'name', label: 'Name', type: 'text' },
        { name: 'type', label: 'Type', type: 'text' },
        { name: 'description', label: 'Description', type: 'text' },
        ...(canUpdate || canDelete ? [{ name: '_actions', label: '', type: 'row_actions' as const, align: 'right' as const, width: '80px' }] : []),
    ];

    return (
        <Deferred data="templates_list" fallback={<TableSkeleton />}>
            {templates_list && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-sm">
                            {templates_list.length} template{templates_list.length !== 1 ? 's' : ''}
                        </p>
                        <CreateButton size="sm" onClick={openNew}>
                            <Plus className="mr-1.5 size-4" />
                            New Template
                        </CreateButton>
                    </div>
                    {templates_list.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No templates yet.</p>
                    ) : (
                        <Table
                            columns={columns}
                            data={asPaginatedData(
                                templates_list.map((t) => ({
                                    id: t.id,
                                    name: t.name,
                                    type: t.type.charAt(0).toUpperCase() + t.type.slice(1),
                                    description: t.description ?? '—',
                                    _actions: true,
                                    _onEdit: canUpdate ? () => openEdit(t) : undefined,
                                    _onDelete: canDelete ? () => handleDelete(t) : undefined,
                                })),
                            )}
                            selectedIds={[]}
                        />
                    )}
                    <TemplateForm
                        key={editing?.id ?? 'new'}
                        open={(canCreate || canUpdate) && formOpen}
                        onClose={() => setFormOpen(false)}
                        template={editing}
                    />
                </div>
            )}
        </Deferred>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Proposals({
    tabs,
    proposal_statuses,
    contract_statuses,
    overview,
    proposals_list,
    contracts_list,
    templates_list,
    readOnly,
}: Props) {
    return (
        <PermissionProvider readOnly={readOnly}>
            <ToolLayout
                title="Proposals & Contracts"
                description="Proposal creation and contract management."
                icon={<FileText className="size-6" />}
                tabs={tabs}
            >
                {(active) => (
                    <>
                        {active === 'overview' && (
                            <OverviewTab overview={overview} proposalStatuses={proposal_statuses} />
                        )}
                        {active === 'proposals' && (
                            <ProposalsTab proposals_list={proposals_list} proposalStatuses={proposal_statuses} templates_list={templates_list} />
                        )}
                        {active === 'contracts' && (
                            <ContractsTab
                                contracts_list={contracts_list}
                                contractStatuses={contract_statuses}
                                proposals_list={proposals_list}
                            />
                        )}
                        {active === 'templates' && <TemplatesTab templates_list={templates_list} />}
                    </>
                )}
            </ToolLayout>
        </PermissionProvider>
    );
}
