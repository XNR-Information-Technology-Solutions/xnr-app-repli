import { Deferred, router, useForm } from '@inertiajs/react';
import { CalendarDays, CheckSquare, FileText, Loader2, Plus, Video } from 'lucide-react';
import { useState } from 'react';
import * as ActionItemController from '@/actions/App/Http/Controllers/Meetings/ActionItemController';
import * as MeetingController from '@/actions/App/Http/Controllers/Meetings/MeetingController';
import * as MeetingNoteController from '@/actions/App/Http/Controllers/Meetings/MeetingNoteController';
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

// ─── Types ───────────────────────────────────────────────────────────────────

type StatusOption = { value: string; label: string; color: string };

type MeetingRow = {
    id: number;
    title: string;
    description: string | null;
    scheduled_at: string | null;
    duration_minutes: number | null;
    notes_count: number;
    action_items_count: number;
    creator: { id: number; name: string } | null;
};

type NoteRow = {
    id: number;
    meeting_id: number | null;
    meeting_title: string | null;
    title: string;
    content: string;
    created_at: string | null;
    creator: { id: number; name: string } | null;
};

type ActionItemRow = {
    id: number;
    meeting_id: number | null;
    meeting_title: string | null;
    title: string;
    description: string | null;
    status: string;
    due_date: string | null;
    completed_at: string | null;
    assignee: { id: number; name: string } | null;
    creator: { id: number; name: string } | null;
};

type OverviewData = {
    total_meetings: number;
    upcoming_this_week: number;
    total_notes: number;
    open_action_items: number;
    recent_meetings: Array<{
        id: number;
        title: string;
        scheduled_at: string | null;
        duration_minutes: number | null;
        notes_count: number;
        action_items_count: number;
    }>;
};

type Member = { id: number; name: string };
type MeetingOption = { id: number; title: string };

type Props = {
    tabs: TabDefinition[];
    action_item_statuses: StatusOption[];
    overview?: OverviewData;
    meetings_list?: MeetingRow[];
    notes_list?: NoteRow[];
    action_items_list?: ActionItemRow[];
    members?: Member[];
    meetings_for_select?: MeetingOption[];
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
    };
    return map[color] ?? map['gray'];
}

function formatDate(date: string | null): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateTime(iso: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

function formatDuration(minutes: number | null): string {
    if (!minutes) return '—';
    if (minutes < 60) return `${minutes}m`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function isoToLocalInput(iso: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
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

// ─── StatCard ─────────────────────────────────────────────────────────────────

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

const recentMeetingColumns: ColumnDefinition[] = [
    { name: 'title', label: 'Title', type: 'text' },
    { name: 'scheduled_at', label: 'Scheduled', type: 'text' },
    { name: 'duration', label: 'Duration', type: 'text' },
    { name: 'notes', label: 'Notes', type: 'text' },
    { name: 'actions_count', label: 'Action Items', type: 'text' },
];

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
                        <StatCard label="Total Meetings" value={overview.total_meetings} icon={<Video className="size-4" />} />
                        <StatCard label="Upcoming This Week" value={overview.upcoming_this_week} icon={<CalendarDays className="size-4" />} />
                        <StatCard label="Total Notes" value={overview.total_notes} icon={<FileText className="size-4" />} />
                        <StatCard label="Open Action Items" value={overview.open_action_items} icon={<CheckSquare className="size-4" />} />
                    </div>
                    <div>
                        <h3 className="mb-3 text-sm font-medium">Recent Meetings</h3>
                        {overview.recent_meetings.length === 0 ? (
                            <p className="text-muted-foreground text-sm">No meetings yet.</p>
                        ) : (
                            <Table
                                columns={recentMeetingColumns}
                                data={asPaginatedData(
                                    overview.recent_meetings.map((m) => ({
                                        id: m.id,
                                        title: m.title,
                                        scheduled_at: formatDateTime(m.scheduled_at),
                                        duration: formatDuration(m.duration_minutes),
                                        notes: m.notes_count,
                                        actions_count: m.action_items_count,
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

// ─── Meeting Form ─────────────────────────────────────────────────────────────

function MeetingForm({ open, onClose, meeting }: { open: boolean; onClose: () => void; meeting: MeetingRow | null }) {
    const isEdit = meeting !== null;
    const form = useForm({
        title: meeting?.title ?? '',
        description: meeting?.description ?? '',
        scheduled_at: isoToLocalInput(meeting?.scheduled_at ?? null),
        duration_minutes: String(meeting?.duration_minutes ?? ''),
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (isEdit) {
            form.patch(MeetingController.update(meeting!.id).url, { onSuccess: onClose });
        } else {
            form.post(MeetingController.store().url, { onSuccess: onClose });
        }
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'meeting-form', title: isEdit ? 'Edit Meeting' : 'New Meeting', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="meeting-title">Title</Label>
                    <Input id="meeting-title" value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} required />
                    {form.errors.title && <p className="text-destructive text-xs">{form.errors.title}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="meeting-desc">Agenda / Description</Label>
                    <Textarea id="meeting-desc" rows={3} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="meeting-scheduled">Date &amp; Time</Label>
                        <Input
                            id="meeting-scheduled"
                            type="datetime-local"
                            value={form.data.scheduled_at}
                            onChange={(e) => form.setData('scheduled_at', e.target.value)}
                            required
                        />
                        {form.errors.scheduled_at && <p className="text-destructive text-xs">{form.errors.scheduled_at}</p>}
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="meeting-duration">Duration (minutes)</Label>
                        <Input
                            id="meeting-duration"
                            type="number"
                            min={1}
                            max={1440}
                            placeholder="e.g. 60"
                            value={form.data.duration_minutes}
                            onChange={(e) => form.setData('duration_minutes', e.target.value)}
                        />
                    </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        {isEdit ? 'Save Changes' : 'Create Meeting'}
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Meetings Tab ─────────────────────────────────────────────────────────────

function MeetingsTab({ meetings_list }: { meetings_list: MeetingRow[] | undefined }) {
    const { canCreate, canUpdate, canDelete } = usePermissionContext();
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<MeetingRow | null>(null);

    function openNew() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(meeting: MeetingRow) {
        setEditing(meeting);
        setFormOpen(true);
    }

    function handleDelete(meeting: MeetingRow) {
        if (!confirm(`Delete meeting "${meeting.title}"?`)) return;
        router.delete(MeetingController.destroy(meeting.id).url);
    }

    const columns: ColumnDefinition[] = [
        { name: 'title', label: 'Title', type: 'text' },
        { name: 'scheduled_at', label: 'Scheduled', type: 'text' },
        { name: 'duration', label: 'Duration', type: 'text' },
        { name: 'notes', label: 'Notes', type: 'text' },
        { name: 'actions_count', label: 'Action Items', type: 'text' },
        { name: 'creator', label: 'Created By', type: 'text' },
        ...(canUpdate || canDelete ? [{ name: '_actions', label: '', type: 'row_actions' as const, align: 'right' as const, width: '80px' }] : []),
    ];

    return (
        <Deferred
            data="meetings_list"
            fallback={<TableSkeleton />}
        >
            {meetings_list && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-sm">
                            {meetings_list.length} meeting{meetings_list.length !== 1 ? 's' : ''}
                        </p>
                        <CreateButton size="sm" onClick={openNew}>
                            <Plus className="mr-1.5 size-4" />
                            New Meeting
                        </CreateButton>
                    </div>
                    {meetings_list.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No meetings yet.</p>
                    ) : (
                        <Table
                            columns={columns}
                            data={asPaginatedData(
                                meetings_list.map((m) => ({
                                    id: m.id,
                                    title: m.title,
                                    scheduled_at: formatDateTime(m.scheduled_at),
                                    duration: formatDuration(m.duration_minutes),
                                    notes: m.notes_count,
                                    actions_count: m.action_items_count,
                                    creator: m.creator?.name ?? '—',
                                    _actions: true,
                                    _onEdit: canUpdate ? () => openEdit(m) : undefined,
                                    _onDelete: canDelete ? () => handleDelete(m) : undefined,
                                })),
                            )}
                            selectedIds={[]}
                        />
                    )}
                    <MeetingForm key={editing?.id ?? 'new'} open={(canCreate || canUpdate) && formOpen} onClose={() => setFormOpen(false)} meeting={editing} />
                </div>
            )}
        </Deferred>
    );
}

// ─── Note Form ────────────────────────────────────────────────────────────────

function NoteForm({
    open,
    onClose,
    note,
    meetingsForSelect,
}: {
    open: boolean;
    onClose: () => void;
    note: NoteRow | null;
    meetingsForSelect: MeetingOption[];
}) {
    const isEdit = note !== null;
    const form = useForm({
        meeting_id: String(note?.meeting_id ?? ''),
        title: note?.title ?? '',
        content: note?.content ?? '',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (isEdit) {
            form.patch(MeetingNoteController.update(note!.id).url, { onSuccess: onClose });
        } else {
            form.post(MeetingNoteController.store().url, { onSuccess: onClose });
        }
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'note-form', title: isEdit ? 'Edit Note' : 'New Note', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label>Linked Meeting (optional)</Label>
                    <Select value={form.data.meeting_id} onValueChange={(v) => form.setData('meeting_id', v === 'none' ? '' : v)}>
                        <SelectTrigger>
                            <SelectValue placeholder="No meeting" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">No meeting</SelectItem>
                            {meetingsForSelect.map((m) => (
                                <SelectItem key={m.id} value={String(m.id)}>
                                    {m.title}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="note-title">Title</Label>
                    <Input id="note-title" value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} required />
                    {form.errors.title && <p className="text-destructive text-xs">{form.errors.title}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="note-content">Content</Label>
                    <Textarea id="note-content" rows={8} value={form.data.content} onChange={(e) => form.setData('content', e.target.value)} required />
                    {form.errors.content && <p className="text-destructive text-xs">{form.errors.content}</p>}
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        {isEdit ? 'Save Changes' : 'Create Note'}
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Notes Tab ────────────────────────────────────────────────────────────────

function NotesTab({
    notes_list,
    meetingsForSelect,
}: {
    notes_list: NoteRow[] | undefined;
    meetingsForSelect: MeetingOption[] | undefined;
}) {
    const { canCreate, canUpdate, canDelete } = usePermissionContext();
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<NoteRow | null>(null);

    function openNew() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(note: NoteRow) {
        setEditing(note);
        setFormOpen(true);
    }

    function handleDelete(note: NoteRow) {
        if (!confirm(`Delete note "${note.title}"?`)) return;
        router.delete(MeetingNoteController.destroy(note.id).url);
    }

    const columns: ColumnDefinition[] = [
        { name: 'title', label: 'Title', type: 'text' },
        { name: 'meeting', label: 'Meeting', type: 'text' },
        { name: 'creator', label: 'Author', type: 'text' },
        { name: 'created_at', label: 'Created', type: 'text' },
        ...(canUpdate || canDelete ? [{ name: '_actions', label: '', type: 'row_actions' as const, align: 'right' as const, width: '80px' }] : []),
    ];

    return (
        <Deferred
            data="notes_list"
            fallback={<TableSkeleton />}
        >
            {notes_list && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-sm">
                            {notes_list.length} note{notes_list.length !== 1 ? 's' : ''}
                        </p>
                        <CreateButton size="sm" onClick={openNew}>
                            <Plus className="mr-1.5 size-4" />
                            New Note
                        </CreateButton>
                    </div>
                    {notes_list.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No notes yet.</p>
                    ) : (
                        <Table
                            columns={columns}
                            data={asPaginatedData(
                                notes_list.map((n) => ({
                                    id: n.id,
                                    title: n.title,
                                    meeting: n.meeting_title ?? '—',
                                    creator: n.creator?.name ?? '—',
                                    created_at: formatDate(n.created_at),
                                    _actions: true,
                                    _onEdit: canUpdate ? () => openEdit(n) : undefined,
                                    _onDelete: canDelete ? () => handleDelete(n) : undefined,
                                })),
                            )}
                            selectedIds={[]}
                        />
                    )}
                    <NoteForm key={editing?.id ?? 'new'} open={(canCreate || canUpdate) && formOpen} onClose={() => setFormOpen(false)} note={editing} meetingsForSelect={meetingsForSelect ?? []} />
                </div>
            )}
        </Deferred>
    );
}

// ─── Action Item Form ─────────────────────────────────────────────────────────

function ActionItemForm({
    open,
    onClose,
    actionItem,
    actionItemStatuses,
    members,
    meetingsForSelect,
}: {
    open: boolean;
    onClose: () => void;
    actionItem: ActionItemRow | null;
    actionItemStatuses: StatusOption[];
    members: Member[];
    meetingsForSelect: MeetingOption[];
}) {
    const isEdit = actionItem !== null;
    const form = useForm({
        meeting_id: String(actionItem?.meeting_id ?? ''),
        assigned_to: String(actionItem?.assignee?.id ?? ''),
        title: actionItem?.title ?? '',
        description: actionItem?.description ?? '',
        status: actionItem?.status ?? 'open',
        due_date: actionItem?.due_date ?? '',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (isEdit) {
            form.patch(ActionItemController.update(actionItem!.id).url, { onSuccess: onClose });
        } else {
            form.post(ActionItemController.store().url, { onSuccess: onClose });
        }
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'action-item-form', title: isEdit ? 'Edit Action Item' : 'New Action Item', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="ai-title">Title</Label>
                    <Input id="ai-title" value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} required />
                    {form.errors.title && <p className="text-destructive text-xs">{form.errors.title}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="ai-desc">Description</Label>
                    <Textarea id="ai-desc" rows={3} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                        <Label>Status</Label>
                        <Select value={form.data.status} onValueChange={(v) => form.setData('status', v)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {actionItemStatuses.map((s) => (
                                    <SelectItem key={s.value} value={s.value}>
                                        {s.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="ai-due">Due Date</Label>
                        <Input id="ai-due" type="date" value={form.data.due_date} onChange={(e) => form.setData('due_date', e.target.value)} />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                        <Label>Assigned To</Label>
                        <Select value={form.data.assigned_to} onValueChange={(v) => form.setData('assigned_to', v === 'unassigned' ? '' : v)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Unassigned" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="unassigned">Unassigned</SelectItem>
                                {members.map((m) => (
                                    <SelectItem key={m.id} value={String(m.id)}>
                                        {m.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Linked Meeting</Label>
                        <Select value={form.data.meeting_id} onValueChange={(v) => form.setData('meeting_id', v === 'none' ? '' : v)}>
                            <SelectTrigger>
                                <SelectValue placeholder="No meeting" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">No meeting</SelectItem>
                                {meetingsForSelect.map((m) => (
                                    <SelectItem key={m.id} value={String(m.id)}>
                                        {m.title}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        {isEdit ? 'Save Changes' : 'Create Action Item'}
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Action Items Tab ─────────────────────────────────────────────────────────

function ActionItemsTab({
    action_items_list,
    actionItemStatuses,
    members,
    meetingsForSelect,
}: {
    action_items_list: ActionItemRow[] | undefined;
    actionItemStatuses: StatusOption[];
    members: Member[] | undefined;
    meetingsForSelect: MeetingOption[] | undefined;
}) {
    const { canCreate, canUpdate, canDelete } = usePermissionContext();
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<ActionItemRow | null>(null);

    function openNew() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(item: ActionItemRow) {
        setEditing(item);
        setFormOpen(true);
    }

    function handleDelete(item: ActionItemRow) {
        if (!confirm(`Delete action item "${item.title}"?`)) return;
        router.delete(ActionItemController.destroy(item.id).url);
    }

    const columns: ColumnDefinition[] = [
        { name: 'title', label: 'Title', type: 'text' },
        {
            name: 'status',
            label: 'Status',
            type: 'badge',
            badgeColors: Object.fromEntries(actionItemStatuses.map((s) => [s.value, colorClass(s.color)])),
        },
        { name: 'assignee', label: 'Assigned To', type: 'text' },
        { name: 'due_date', label: 'Due', type: 'text' },
        { name: 'meeting', label: 'Meeting', type: 'text' },
        ...(canUpdate || canDelete ? [{ name: '_actions', label: '', type: 'row_actions' as const, align: 'right' as const, width: '80px' }] : []),
    ];

    return (
        <Deferred
            data="action_items_list"
            fallback={<TableSkeleton />}
        >
            {action_items_list && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-sm">
                            {action_items_list.length} action item{action_items_list.length !== 1 ? 's' : ''}
                        </p>
                        <CreateButton size="sm" onClick={openNew}>
                            <Plus className="mr-1.5 size-4" />
                            New Action Item
                        </CreateButton>
                    </div>
                    {action_items_list.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No action items yet.</p>
                    ) : (
                        <Table
                            columns={columns}
                            data={asPaginatedData(
                                action_items_list.map((a) => ({
                                    id: a.id,
                                    title: a.title,
                                    status: a.status,
                                    assignee: a.assignee?.name ?? '—',
                                    due_date: formatDate(a.due_date),
                                    meeting: a.meeting_title ?? '—',
                                    _actions: true,
                                    _onEdit: canUpdate ? () => openEdit(a) : undefined,
                                    _onDelete: canDelete ? () => handleDelete(a) : undefined,
                                })),
                            )}
                            selectedIds={[]}
                        />
                    )}
                    <ActionItemForm
                        key={editing?.id ?? 'new'}
                        open={(canCreate || canUpdate) && formOpen}
                        onClose={() => setFormOpen(false)}
                        actionItem={editing}
                        actionItemStatuses={actionItemStatuses}
                        members={members ?? []}
                        meetingsForSelect={meetingsForSelect ?? []}
                    />
                </div>
            )}
        </Deferred>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Meetings({
    tabs,
    action_item_statuses,
    overview,
    meetings_list,
    notes_list,
    action_items_list,
    members,
    meetings_for_select,
    readOnly,
}: Props) {
    return (
        <PermissionProvider readOnly={readOnly}>
            <ToolLayout
                title="Meetings & Notes"
                description="Schedule meetings, record notes, and track action items with your team and client."
                icon={<Video className="size-6" />}
                tabs={tabs}
            >
                {(active) => (
                    <>
                        {active === 'overview' && <OverviewTab overview={overview} />}
                        {active === 'meetings' && <MeetingsTab meetings_list={meetings_list} />}
                        {active === 'notes' && <NotesTab notes_list={notes_list} meetingsForSelect={meetings_for_select} />}
                        {active === 'action-items' && (
                            <ActionItemsTab
                                action_items_list={action_items_list}
                                actionItemStatuses={action_item_statuses}
                                members={members}
                                meetingsForSelect={meetings_for_select}
                            />
                        )}
                    </>
                )}
            </ToolLayout>
        </PermissionProvider>
    );
}
