import { Deferred, router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Clock, DollarSign, Loader2, Play, Square, Timer, Users } from 'lucide-react';
import { useEffect, useState, useMemo } from 'react';
import * as TimeEntryController from '@/actions/App/Http/Controllers/TimeTracking/TimeEntryController';
import { CreateButton, PermissionProvider, usePermissionContext } from '@/components/permission-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { TableFilters } from '@/generators/index/filters';
import { Table } from '@/generators/index/table';
import { SidePanelGenerator } from '@/generators/side-panel';
import ToolLayout from '@/layouts/tool-layout';
import type { ColumnDefinition, PaginatedData, TabDefinition } from '@/types';

// ─── Types ───────────────────────────────────────────────────────────────────

type EntryRow = {
    id: number;
    description: string | null;
    user: { id: number; name: string } | null;
    project: { id: number; name: string } | null;
    date: string | null;
    started_at: string | null;
    ended_at: string | null;
    duration_seconds: number | null;
    billable: boolean;
    invoiced: boolean;
};

type OverviewData = {
    total_seconds_this_week: number;
    billable_seconds_this_week: number;
    running_count: number;
    members_logged_this_week: number;
    recent_entries: EntryRow[];
};

type TimesheetData = {
    week_start: string;
    week_end: string;
    days: string[];
    rows: Array<{
        user: { id: number; name: string } | null;
        days: Record<string, number>;
        total: number;
    }>;
};

type ReportsData = {
    by_project: Array<{
        project: { id: number; name: string } | null;
        total_seconds: number;
        billable_seconds: number;
    }>;
    by_member: Array<{
        user: { id: number; name: string } | null;
        total_seconds: number;
        billable_seconds: number;
    }>;
};

type ProjectOption = { id: number; name: string };

type Props = {
    tabs: TabDefinition[];
    overview?: OverviewData;
    entries?: EntryRow[];
    timesheets?: TimesheetData;
    reports?: ReportsData;
    billing?: EntryRow[];
    projects?: ProjectOption[];
    entry_filters?: Record<string, string>;
    readOnly?: boolean;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatSeconds(seconds: number | null): string {
    if (!seconds || seconds < 0) {
        return '0:00:00';
    }
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatHours(seconds: number): string {
    return `${(seconds / 3600).toFixed(1)}h`;
}

function formatDate(date: string | null): string {
    if (!date) {
        return '—';
    }
    return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTimeRange(startedAt: string | null, endedAt: string | null, date: string | null): string {
    const fmt = (iso: string) => {
        const d = new Date(iso);
        const h = d.getHours();
        const m = String(d.getMinutes()).padStart(2, '0');
        const ampm = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 === 0 ? 12 : h % 12;
        return `${h12}:${m} ${ampm}`;
    };
    const datePart = date
        ? new Date(date + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
        : null;
    if (!startedAt) {
        return datePart ?? '—';
    }
    const start = fmt(startedAt);
    const end = endedAt ? fmt(endedAt) : '…';
    return datePart ? `${start}–${end}  |  ${datePart}` : `${start}–${end}`;
}

function todayIso(): string {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}


function buildMonthOptions(): { label: string; value: string }[] {
    const options: { label: string; value: string }[] = [];
    const d = new Date();
    for (let i = 0; i < 12; i++) {
        const year = d.getFullYear();
        const month = d.getMonth();
        const value = `${year}-${String(month + 1).padStart(2, '0')}`;
        const label = new Date(year, month, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
        options.push({ label, value });
        d.setMonth(d.getMonth() - 1);
    }
    return options;
}

function nowTimeInput(): string {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function isoToTimeInput(iso: string | null): string {
    if (!iso) {
        return '';
    }
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function localDateTimeToISO(date: string, time: string): string {
    return new Date(`${date}T${time}:00`).toISOString();
}

// ─── Live tick ───────────────────────────────────────────────────────────────

function useLiveTick(): number {
    const [now, setNow] = useState<number>(Date.now);
    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(id);
    }, []);
    return now;
}

// ─── StatCard ─────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon }: { label: string; value: string | number; icon: React.ReactNode }) {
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

// ─── Entry Form Panel ─────────────────────────────────────────────────────────

function EntryPanel({
    open,
    onClose,
    entry,
    projects,
}: {
    open: boolean;
    onClose: () => void;
    entry: EntryRow | null;
    projects: ProjectOption[];
}) {
    const isEdit = entry !== null;
    const [desc, setDesc] = useState('');
    const [projectId, setProjectId] = useState('none');
    const [billable, setBillable] = useState(false);
    const [date, setDate] = useState(todayIso());
    const [startedTime, setStartedTime] = useState(nowTimeInput());
    const [endedTime, setEndedTime] = useState('');
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (!open) {
            return;
        }
        /* eslint-disable react-hooks/set-state-in-effect */
        setDesc(entry?.description ?? '');
        setProjectId(String(entry?.project?.id ?? 'none'));
        setBillable(entry?.billable ?? false);
        setDate(entry?.date ?? todayIso());
        setStartedTime(isoToTimeInput(entry?.started_at ?? null) || nowTimeInput());
        setEndedTime(isoToTimeInput(entry?.ended_at ?? null));
        setProcessing(false);
        setErrors({});
        /* eslint-enable react-hooks/set-state-in-effect */
    }, [open, entry]);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setErrors({});

        if (endedTime && endedTime <= startedTime) {
            setErrors({ ended_at: 'End time must be after start time.' });
            return;
        }

        const payload = {
            description: desc || null,
            project_id: projectId && projectId !== 'none' ? Number(projectId) : null,
            billable,
            date,
            started_at: localDateTimeToISO(date, startedTime),
            ended_at: endedTime ? localDateTimeToISO(date, endedTime) : null,
        };
        setProcessing(true);
        if (isEdit) {
            router.patch(TimeEntryController.update(entry!.id).url, payload, {
                preserveScroll: true,
                onSuccess: () => {
                    setProcessing(false);
                    onClose();
                },
                onError: (errs) => {
                    setProcessing(false);
                    setErrors(errs as Record<string, string>);
                },
            });
        } else {
            router.post(TimeEntryController.store().url, payload, {
                preserveScroll: true,
                onSuccess: () => {
                    setProcessing(false);
                    onClose();
                },
                onError: (errs) => {
                    setProcessing(false);
                    setErrors(errs as Record<string, string>);
                },
            });
        }
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'entry-form', title: isEdit ? 'Edit Entry' : 'Manual Entry', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="entry-desc">Description</Label>
                    <Textarea
                        id="entry-desc"
                        rows={2}
                        placeholder="What are you working on?"
                        value={desc}
                        onChange={(e) => setDesc(e.target.value)}
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Project</Label>
                    <Select value={projectId} onValueChange={setProjectId}>
                        <SelectTrigger>
                            <SelectValue placeholder="No project" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">No project</SelectItem>
                            {projects.map((p) => (
                                <SelectItem key={p.id} value={String(p.id)}>
                                    {p.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="entry-date">Date</Label>
                    <Input id="entry-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="entry-start">Start</Label>
                        <Input
                            id="entry-start"
                            type="time"
                            value={startedTime}
                            onChange={(e) => setStartedTime(e.target.value)}
                            required
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="entry-end">End <span className="text-muted-foreground font-normal text-xs">(optional)</span></Label>
                        <Input
                            id="entry-end"
                            type="time"
                            value={endedTime}
                            onChange={(e) => setEndedTime(e.target.value)}
                            className={errors.ended_at ? 'border-destructive' : ''}
                        />
                        {errors.ended_at && (
                            <p className="text-destructive text-xs">{errors.ended_at}</p>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Checkbox
                        id="entry-billable"
                        checked={billable}
                        onCheckedChange={(v) => setBillable(Boolean(v))}
                    />
                    <Label htmlFor="entry-billable" className="cursor-pointer">
                        Billable
                    </Label>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <Button type="submit" disabled={processing}>
                        {processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        {isEdit ? 'Save Changes' : 'Save Entry'}
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Stop Timer Panel ────────────────────────────────────────────────────────

function StopTimerPanel({
    open,
    onClose,
    entry,
    projects,
}: {
    open: boolean;
    onClose: () => void;
    entry: EntryRow | null;
    projects: ProjectOption[];
}) {
    const now = useLiveTick();
    const [desc, setDesc] = useState('');
    const [projectId, setProjectId] = useState('none');
    const [billable, setBillable] = useState(false);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        if (!open) {
            return;
        }
        /* eslint-disable react-hooks/set-state-in-effect */
        setDesc(entry?.description ?? '');
        setProjectId(String(entry?.project?.id ?? 'none'));
        setBillable(entry?.billable ?? false);
        setProcessing(false);
        /* eslint-enable react-hooks/set-state-in-effect */
    }, [open, entry]);

    const elapsed = entry?.started_at
        ? Math.floor((now - new Date(entry.started_at).getTime()) / 1000)
        : 0;

    function handleStop(e: React.FormEvent) {
        e.preventDefault();
        if (!entry) {
            return;
        }
        setProcessing(true);
        router.patch(
            TimeEntryController.update(entry.id).url,
            {
                description: desc || null,
                project_id: projectId && projectId !== 'none' ? Number(projectId) : null,
                billable,
                ended_at: new Date().toISOString(),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setProcessing(false);
                    onClose();
                },
                onError: () => setProcessing(false),
            },
        );
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'stop-timer', title: 'Stop Timer', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleStop} className="flex flex-col gap-4">
                <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 dark:border-green-900/40 dark:bg-green-950/20">
                    <span className="size-2 animate-pulse rounded-full bg-green-500" />
                    <span className="text-muted-foreground text-sm">Elapsed</span>
                    <span className="ml-auto font-mono text-sm font-semibold tabular-nums text-green-700 dark:text-green-400">
                        {formatSeconds(elapsed)}
                    </span>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="stop-desc">Description</Label>
                    <Textarea
                        id="stop-desc"
                        rows={2}
                        placeholder="What did you work on?"
                        value={desc}
                        onChange={(e) => setDesc(e.target.value)}
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Project</Label>
                    <Select value={projectId} onValueChange={setProjectId}>
                        <SelectTrigger>
                            <SelectValue placeholder="No project" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">No project</SelectItem>
                            {projects.map((p) => (
                                <SelectItem key={p.id} value={String(p.id)}>
                                    {p.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="flex items-center gap-2">
                    <Checkbox
                        id="stop-billable"
                        checked={billable}
                        onCheckedChange={(v) => setBillable(Boolean(v))}
                    />
                    <Label htmlFor="stop-billable" className="cursor-pointer">
                        Billable
                    </Label>
                </div>

                <div className="flex justify-end pt-2">
                    <Button type="submit" disabled={processing}>
                        {processing ? (
                            <Loader2 className="mr-1.5 size-4 animate-spin" />
                        ) : (
                            <Square className="mr-1.5 size-4" />
                        )}
                        Stop & Save
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

function OverviewTab({ overview }: { overview: OverviewData | undefined }) {
    return (
        <Deferred
            data="overview"
            fallback={
                <div className="flex flex-col gap-4">
                    <div className="grid gap-4 md:grid-cols-4">
                        {[...Array(4)].map((_, i) => (
                            <Skeleton key={i} className="h-24 rounded-xl" />
                        ))}
                    </div>
                    <Skeleton className="h-64 rounded-xl" />
                </div>
            }
        >
            {overview && (
                <div className="flex flex-col gap-6">
                    <div className="grid gap-4 md:grid-cols-4">
                        <StatCard
                            label="Hours This Week"
                            value={formatHours(overview.total_seconds_this_week)}
                            icon={<Clock className="size-4" />}
                        />
                        <StatCard
                            label="Billable This Week"
                            value={formatHours(overview.billable_seconds_this_week)}
                            icon={<DollarSign className="size-4" />}
                        />
                        <StatCard
                            label="Running Timers"
                            value={overview.running_count}
                            icon={<Timer className="size-4" />}
                        />
                        <StatCard
                            label="Members Logged"
                            value={overview.members_logged_this_week}
                            icon={<Users className="size-4" />}
                        />
                    </div>

                    <div>
                        <h3 className="mb-3 text-sm font-medium">Recent Entries</h3>
                        {overview.recent_entries.length === 0 ? (
                            <p className="text-muted-foreground text-sm">No entries yet.</p>
                        ) : (
                            <Table
                                columns={[
                                    { name: 'description', label: 'Description', type: 'text' },
                                    { name: 'member', label: 'Member', type: 'text' },
                                    { name: 'project', label: 'Project', type: 'text' },
                                    { name: 'date', label: 'Date', type: 'date' },
                                    { name: 'duration', label: 'Duration', type: 'text', align: 'right' },
                                ]}
                                data={{
                                    data: overview.recent_entries.map((e) => ({
                                        id: e.id,
                                        description: e.description,
                                        member: e.user?.name ?? null,
                                        project: e.project?.name ?? null,
                                        date: e.date,
                                        duration: e.ended_at ? formatSeconds(e.duration_seconds) : 'Running',
                                    })),
                                    current_page: 1, last_page: 1, per_page: overview.recent_entries.length,
                                    total: overview.recent_entries.length, from: 1, to: overview.recent_entries.length, links: [],
                                }}
                                selectedIds={[]}
                            />
                        )}
                    </div>
                </div>
            )}
        </Deferred>
    );
}

// ─── Entries Tab ──────────────────────────────────────────────────────────────

function RunningTimerCard({
    entry,
    now,
    onStop,
    onEdit,
}: {
    entry: EntryRow;
    now: number;
    onStop: () => void;
    onEdit: () => void;
}) {
    const { canUpdate } = usePermissionContext();
    const elapsed = entry.started_at ? Math.floor((now - new Date(entry.started_at).getTime()) / 1000) : 0;

    return (
        <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 dark:border-green-900/40 dark:bg-green-950/20">
            <span className="size-2 animate-pulse rounded-full bg-green-500" />
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{entry.description ?? <span className="text-muted-foreground italic">No description</span>}</p>
                <p className="text-muted-foreground text-xs">
                    {entry.user?.name}
                    {entry.project ? ` · ${entry.project.name}` : ''}
                </p>
            </div>
            <span className="font-mono text-sm font-semibold tabular-nums text-green-700 dark:text-green-400">
                {formatSeconds(elapsed)}
            </span>
            {canUpdate && (
                <>
                    <Button variant="ghost" size="sm" onClick={onEdit}>
                        Edit
                    </Button>
                    <Button variant="outline" size="sm" onClick={onStop}>
                        <Square className="mr-1.5 size-3.5" />
                        Stop
                    </Button>
                </>
            )}
        </div>
    );
}

function EntriesTab({
    entries,
    projects,
    activeFilters,
}: {
    entries: EntryRow[] | undefined;
    projects: ProjectOption[];
    activeFilters: Record<string, string>;
}) {
    const { canDelete } = usePermissionContext();
    const now = useLiveTick();
    const [panelOpen, setPanelOpen] = useState(false);
    const [editing, setEditing] = useState<EntryRow | null>(null);
    const [stopEntry, setStopEntry] = useState<EntryRow | null>(null);
    const [starting, setStarting] = useState(false);
    const monthOptions = useMemo(() => buildMonthOptions(), []);
    const periodFilters = useMemo(() => [
        {
            name: 'period',
            label: 'Period',
            type: 'toggle' as const,
            options: [
                { label: 'All', value: 'all' },
                { label: 'Today', value: 'today' },
                { label: 'This Week', value: 'week' },
                { label: 'Month', value: 'month' },
            ],
        },
        {
            name: 'month',
            label: 'Month',
            type: 'select' as const,
            options: monthOptions,
            dependsOn: { filter: 'period', value: 'month' },
        },
    ], [monthOptions]);

    function handleFilterChange(name: string, value: string | null) {
        const updated = { ...activeFilters, [name]: value ?? undefined };
        const params: Record<string, string> = {};
        Object.entries(updated).forEach(([k, v]) => {
            if (v) params[`filter[${k}]`] = v;
        });
        router.get(window.location.pathname, params, { preserveState: true, preserveScroll: true });
    }
    function openCreate() {
        setEditing(null);
        setPanelOpen(true);
    }

    function openEdit(entry: EntryRow) {
        setEditing(entry);
        setPanelOpen(true);
    }

    function startTimer() {
        const now = new Date();
        setStarting(true);
        router.post(
            TimeEntryController.store().url,
            {
                description: null,
                project_id: null,
                billable: false,
                date: todayIso(),
                started_at: now.toISOString(),
                ended_at: null,
            },
            {
                preserveScroll: true,
                onFinish: () => setStarting(false),
            },
        );
    }

    function deleteEntry(entry: EntryRow) {
        router.delete(TimeEntryController.destroy(entry.id).url, { preserveScroll: true });
    }

    const running = entries?.filter((e) => !e.ended_at) ?? [];
    const completed = entries?.filter((e) => e.ended_at) ?? [];

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium">Entries</h3>
                <div className="flex items-center gap-2">
                    <CreateButton size="sm" variant="outline" onClick={openCreate}>
                        Manual
                    </CreateButton>
                    <CreateButton size="sm" onClick={startTimer} disabled={starting}>
                        {starting ? (
                            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                        ) : (
                            <Play className="mr-1.5 size-3.5" />
                        )}
                        Start Timer
                    </CreateButton>
                </div>
            </div>

            {/* Filter bar */}
            <TableFilters
                filters={periodFilters}
                activeFilters={{ period: activeFilters.period ?? 'all', month: activeFilters.month }}
                onChange={handleFilterChange}
            />

            <Deferred
                data="entries"
                fallback={
                    <div className="flex flex-col gap-3">
                        {[...Array(5)].map((_, i) => (
                            <Skeleton key={i} className="h-14 rounded-xl" />
                        ))}
                    </div>
                }
            >
                {entries !== undefined && (
                    <div className="flex flex-col gap-6">
                        {/* Running timers */}
                        {running.length > 0 && (
                            <div className="flex flex-col gap-2">
                                <h4 className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                                    Running ({running.length})
                                </h4>
                                {running.map((e) => (
                                    <RunningTimerCard
                                        key={e.id}
                                        entry={e}
                                        now={now}
                                        onStop={() => setStopEntry(e)}
                                        onEdit={() => openEdit(e)}
                                    />
                                ))}
                            </div>
                        )}

                        {/* Completed entries grouped by date */}
                        {completed.length === 0 && running.length === 0 && (
                            <p className="text-muted-foreground text-sm">
                                {(activeFilters.period ?? 'all') === 'all'
                                    ? 'No entries yet. Start a timer to begin tracking.'
                                    : 'No entries found for the selected period.'}
                            </p>
                        )}

                        {completed.length > 0 && (() => {
                            const entryColumns: ColumnDefinition[] = [
                                { name: 'description', label: 'Description', type: 'text' },
                                { name: 'billable', label: '', type: 'optional_badge', badgeColors: { Billable: 'text-blue-700 bg-blue-100 dark:text-blue-300 dark:bg-blue-900/40' }, width: '90px' },
                                { name: 'project', label: 'Project', type: 'text' },
                                { name: 'date', label: 'Time', type: 'text' },
                                { name: 'duration', label: 'Duration', type: 'text', align: 'right' },
                                { name: '_actions', label: '', type: 'row_actions', align: 'right', width: '120px' },
                            ];

                            const entryData: PaginatedData = {
                                data: completed.map((e) => ({
                                    id: e.id,
                                    description: e.description,
                                    billable: e.billable ? 'Billable' : '',
                                    project: e.project?.name ?? null,
                                    date: formatTimeRange(e.started_at, e.ended_at, e.date),
                                    _sort_date: e.started_at ?? e.date ?? '',
                                    duration: formatSeconds(e.duration_seconds),
                                    _sort_duration: e.duration_seconds ?? 0,
                                    _actions: true,
                                    _onEdit: () => openEdit(e),
                                    _onDelete: canDelete ? () => deleteEntry(e) : undefined,
                                })),
                                current_page: 1,
                                last_page: 1,
                                per_page: completed.length,
                                total: completed.length,
                                from: 1,
                                to: completed.length,
                                links: [],
                            };

                            return <Table columns={entryColumns} data={entryData} selectedIds={[]} />;
                        })()}
                    </div>
                )}
            </Deferred>

            <StopTimerPanel open={stopEntry !== null} onClose={() => setStopEntry(null)} entry={stopEntry} projects={projects} />
            <EntryPanel open={panelOpen} onClose={() => setPanelOpen(false)} entry={editing} projects={projects} />
        </div>
    );
}

// ─── Timesheets Tab ───────────────────────────────────────────────────────────

function TimesheetsTab({ timesheets }: { timesheets: TimesheetData | undefined }) {
    const [weekOffset, setWeekOffset] = useState(0);

    function navigate(delta: number) {
        const next = weekOffset + delta;
        setWeekOffset(next);
        router.reload({
            data: { week: next },
            only: ['timesheets'],
        });
    }

    return (
        <Deferred
            data="timesheets"
            fallback={<Skeleton className="h-64 rounded-xl" />}
        >
            {timesheets && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                        <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
                            <ChevronLeft className="size-4" />
                        </Button>
                        <span className="text-sm font-medium">
                            {formatDate(timesheets.week_start)} – {formatDate(timesheets.week_end)}
                        </span>
                        <Button variant="outline" size="sm" onClick={() => navigate(1)}>
                            <ChevronRight className="size-4" />
                        </Button>
                        {weekOffset !== 0 && (
                            <Button variant="ghost" size="sm" onClick={() => navigate(-weekOffset)}>
                                This week
                            </Button>
                        )}
                    </div>

                    {timesheets.rows.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No time logged this week.</p>
                    ) : (
                        <div className="overflow-x-auto rounded-md border">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">Member</th>
                                        {timesheets.days.map((d) => (
                                            <th key={d} className="px-3 py-3 text-center text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                                {new Date(d).toLocaleDateString(undefined, { weekday: 'short' })}
                                                <br />
                                                <span className="font-normal normal-case">
                                                    {new Date(d).getDate()}
                                                </span>
                                            </th>
                                        ))}
                                        <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-muted-foreground">Total</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {timesheets.rows.map((row) => (
                                        <tr key={row.user?.id} className="group transition-colors hover:bg-muted/50">
                                            <td className="px-4 py-3 font-medium">{row.user?.name ?? '—'}</td>
                                            {timesheets.days.map((d) => (
                                                <td key={d} className="px-3 py-3 text-center font-mono text-xs">
                                                    {row.days[d] ? formatHours(row.days[d]) : <span className="text-muted-foreground">—</span>}
                                                </td>
                                            ))}
                                            <td className="px-4 py-3 text-right font-mono text-xs font-semibold">
                                                {formatHours(row.total)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </Deferred>
    );
}

// ─── Reports Tab ──────────────────────────────────────────────────────────────

function ReportsTab({ reports }: { reports: ReportsData | undefined }) {
    const [view, setView] = useState<'project' | 'member'>('project');

    return (
        <Deferred
            data="reports"
            fallback={
                <div className="flex flex-col gap-4">
                    <Skeleton className="h-8 rounded-lg w-48" />
                    <Skeleton className="h-48 rounded-xl" />
                </div>
            }
        >
            {reports && (
                <div className="flex flex-col gap-4">
                    <TableFilters
                        filters={[
                            {
                                name: 'view',
                                label: 'View',
                                type: 'toggle',
                                options: [
                                    { label: 'By Project', value: 'project' },
                                    { label: 'By Team Member', value: 'member' },
                                ],
                            },
                        ]}
                        activeFilters={{ view }}
                        onChange={(_, value) => setView((value ?? 'project') as 'project' | 'member')}
                    />

                    {view === 'project' && (
                        reports.by_project.length === 0 ? (
                            <p className="text-muted-foreground text-sm">No data yet.</p>
                        ) : (
                            <Table
                                columns={[
                                    { name: 'project', label: 'Project', type: 'text' },
                                    { name: 'total', label: 'Total', type: 'text', align: 'right' },
                                    { name: 'billable', label: 'Billable', type: 'text', align: 'right' },
                                ]}
                                data={{
                                    data: reports.by_project.map((row, i) => ({
                                        id: i,
                                        project: row.project?.name ?? null,
                                        total: formatHours(row.total_seconds),
                                        billable: formatHours(row.billable_seconds),
                                        _sort_total: row.total_seconds,
                                        _sort_billable: row.billable_seconds,
                                    })),
                                    current_page: 1, last_page: 1, per_page: reports.by_project.length,
                                    total: reports.by_project.length, from: 1, to: reports.by_project.length, links: [],
                                }}
                                selectedIds={[]}
                            />
                        )
                    )}

                    {view === 'member' && (
                        reports.by_member.length === 0 ? (
                            <p className="text-muted-foreground text-sm">No data yet.</p>
                        ) : (
                            <Table
                                columns={[
                                    { name: 'member', label: 'Member', type: 'text' },
                                    { name: 'total', label: 'Total', type: 'text', align: 'right' },
                                    { name: 'billable', label: 'Billable', type: 'text', align: 'right' },
                                ]}
                                data={{
                                    data: reports.by_member.map((row, i) => ({
                                        id: i,
                                        member: row.user?.name ?? null,
                                        total: formatHours(row.total_seconds),
                                        billable: formatHours(row.billable_seconds),
                                        _sort_total: row.total_seconds,
                                        _sort_billable: row.billable_seconds,
                                    })),
                                    current_page: 1, last_page: 1, per_page: reports.by_member.length,
                                    total: reports.by_member.length, from: 1, to: reports.by_member.length, links: [],
                                }}
                                selectedIds={[]}
                            />
                        )
                    )}
                </div>
            )}
        </Deferred>
    );
}

// ─── Billing Tab ──────────────────────────────────────────────────────────────

function BillingTab({ billing }: { billing: EntryRow[] | undefined }) {
    const [invoicing, setInvoicing] = useState<string | null>(null);

    function markInvoiced(projectKey: string, entryIds: number[]) {
        setInvoicing(projectKey);
        router.post(
            TimeEntryController.markInvoiced().url,
            { entry_ids: entryIds },
            {
                preserveScroll: true,
                onFinish: () => setInvoicing(null),
            },
        );
    }

    return (
        <Deferred
            data="billing"
            fallback={<Skeleton className="h-64 rounded-xl" />}
        >
            {billing !== undefined && (
                <div className="flex flex-col gap-6">
                    {billing.length === 0 ? (
                        <p className="text-muted-foreground text-sm">
                            No uninvoiced billable entries. All caught up.
                        </p>
                    ) : (
                        (() => {
                            // Group by project
                            const grouped = billing.reduce<Record<string, { label: string; entries: EntryRow[] }>>((acc, e) => {
                                const key = String(e.project?.id ?? '__none__');
                                if (!acc[key]) {
                                    acc[key] = { label: e.project?.name ?? 'No project', entries: [] };
                                }
                                acc[key].entries.push(e);
                                return acc;
                            }, {});

                            return Object.entries(grouped).map(([key, group]) => {
                                const total = group.entries.reduce((s, e) => s + (e.duration_seconds ?? 0), 0);
                                const entryIds = group.entries.map((e) => e.id);
                                const isLoading = invoicing === key;

                                return (
                                    <div key={key} className="flex flex-col gap-3">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <h4 className="text-sm font-medium">{group.label}</h4>
                                                <p className="text-muted-foreground text-xs">
                                                    {group.entries.length} {group.entries.length === 1 ? 'entry' : 'entries'} · {formatHours(total)}
                                                </p>
                                            </div>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                disabled={isLoading}
                                                onClick={() => markInvoiced(key, entryIds)}
                                            >
                                                {isLoading && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
                                                Mark as Invoiced
                                            </Button>
                                        </div>

                                        <Table
                                            columns={[
                                                { name: 'description', label: 'Description', type: 'text' },
                                                { name: 'member', label: 'Member', type: 'text' },
                                                { name: 'date', label: 'Date', type: 'date' },
                                                { name: 'duration', label: 'Duration', type: 'text', align: 'right' },
                                            ]}
                                            data={{
                                                data: group.entries.map((e) => ({
                                                    id: e.id,
                                                    description: e.description,
                                                    member: e.user?.name ?? null,
                                                    date: e.date,
                                                    duration: formatHours(e.duration_seconds ?? 0),
                                                })),
                                                current_page: 1, last_page: 1, per_page: group.entries.length,
                                                total: group.entries.length, from: 1, to: group.entries.length, links: [],
                                            }}
                                            selectedIds={[]}
                                        />
                                    </div>
                                );
                            });
                        })()
                    )}
                </div>
            )}
        </Deferred>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type PageContentProps = {
    active: string;
    overview: OverviewData | undefined;
    entries: EntryRow[] | undefined;
    timesheets: TimesheetData | undefined;
    reports: ReportsData | undefined;
    billing: EntryRow[] | undefined;
    projects: ProjectOption[];
    entry_filters: Record<string, string>;
};

function PageContent({ active, overview, entries, timesheets, reports, billing, projects, entry_filters }: PageContentProps) {
    if (active === 'overview') {
        return <OverviewTab overview={overview} />;
    }
    if (active === 'entries') {
        return <EntriesTab entries={entries} projects={projects} activeFilters={entry_filters} />;
    }
    if (active === 'timesheets') {
        return <TimesheetsTab timesheets={timesheets} />;
    }
    if (active === 'reports') {
        return <ReportsTab reports={reports} />;
    }
    if (active === 'billing') {
        return <BillingTab billing={billing} />;
    }
    return null;
}

export default function TimeTracking({ tabs, overview, entries, timesheets, reports, billing, projects, entry_filters, readOnly }: Props) {
    return (
        <PermissionProvider readOnly={readOnly}>
            <ToolLayout
                title="Time Tracking"
                description="Track billable hours, timesheets, and project time across your team."
                icon={<Clock className="size-6" />}
                tabs={tabs}
            >
                {(active) => (
                    <PageContent
                        active={active}
                        overview={overview}
                        entries={entries}
                        timesheets={timesheets}
                        reports={reports}
                        billing={billing}
                        projects={projects ?? []}
                        entry_filters={entry_filters ?? {}}
                    />
                )}
            </ToolLayout>
        </PermissionProvider>
    );
}

