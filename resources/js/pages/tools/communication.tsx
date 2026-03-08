import { Deferred, router, useForm } from '@inertiajs/react';
import { Loader2, MessageSquare, Megaphone, Pin, Plus, Activity } from 'lucide-react';
import { useState } from 'react';
import * as AnnouncementController from '@/actions/App/Http/Controllers/Communication/AnnouncementController';
import * as MessageController from '@/actions/App/Http/Controllers/Communication/MessageController';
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

type MessageRow = {
    id: number;
    subject: string;
    body: string | null;
    status: string;
    is_pinned: boolean;
    sent_at: string | null;
    creator: { id: number; name: string } | null;
};

type AnnouncementRow = {
    id: number;
    title: string;
    content: string | null;
    status: string;
    published_at: string | null;
    creator: { id: number; name: string } | null;
};

type ActivityItem = {
    type: 'message' | 'announcement';
    id: number;
    title: string;
    status: string;
    creator: string | null;
    created_at: string | null;
};

type OverviewData = {
    total_messages: number;
    sent_messages: number;
    pinned_messages: number;
    total_announcements: number;
    published_announcements: number;
    recent_activity: ActivityItem[];
};

type Props = {
    tabs: TabDefinition[];
    message_statuses: StatusOption[];
    announcement_statuses: StatusOption[];
    overview?: OverviewData;
    messages_list?: MessageRow[];
    announcements_list?: AnnouncementRow[];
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

function formatDateTime(date: string | null): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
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
    messageStatuses,
    announcementStatuses,
}: {
    overview: OverviewData | undefined;
    messageStatuses: StatusOption[];
    announcementStatuses: StatusOption[];
}) {
    return (
        <Deferred
            data="overview"
            fallback={
                <div className="flex flex-col gap-4">
                    <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
                        {[...Array(5)].map((_, i) => (
                            <Skeleton key={i} className="h-24 rounded-xl" />
                        ))}
                    </div>
                    <Skeleton className="h-64 rounded-xl" />
                </div>
            }
        >
            {overview && (
                <div className="flex flex-col gap-6">
                    <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
                        <StatCard label="Total Messages" value={overview.total_messages} icon={<MessageSquare className="size-4" />} />
                        <StatCard label="Sent Messages" value={overview.sent_messages} icon={<MessageSquare className="size-4" />} />
                        <StatCard label="Pinned Messages" value={overview.pinned_messages} icon={<Pin className="size-4" />} />
                        <StatCard label="Total Announcements" value={overview.total_announcements} icon={<Megaphone className="size-4" />} />
                        <StatCard label="Published" value={overview.published_announcements} icon={<Megaphone className="size-4" />} />
                    </div>
                    <div>
                        <h3 className="mb-3 text-sm font-medium">Recent Activity</h3>
                        {overview.recent_activity.length === 0 ? (
                            <p className="text-muted-foreground text-sm">No activity yet.</p>
                        ) : (
                            <Table
                                columns={[
                                    { name: 'type', label: 'Type', type: 'text' },
                                    { name: 'title', label: 'Title', type: 'text' },
                                    { name: 'status', label: 'Status', type: 'badge', badgeColors: { ...buildBadgeColors(messageStatuses), ...buildBadgeColors(announcementStatuses) } },
                                    { name: 'creator', label: 'By', type: 'text' },
                                    { name: 'created_at', label: 'Date', type: 'text' },
                                ]}
                                data={asPaginatedData(
                                    overview.recent_activity.map((item) => ({
                                        id: item.id,
                                        type: item.type === 'message' ? 'Message' : 'Announcement',
                                        title: item.title,
                                        status: statusLabel(item.status, item.type === 'message' ? messageStatuses : announcementStatuses),
                                        creator: item.creator ?? '—',
                                        created_at: formatDateTime(item.created_at),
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

// ─── Message Form ─────────────────────────────────────────────────────────────

function MessageForm({
    open,
    onClose,
    message,
    messageStatuses,
}: {
    open: boolean;
    onClose: () => void;
    message: MessageRow | null;
    messageStatuses: StatusOption[];
}) {
    const isEdit = message !== null;
    const form = useForm({
        subject: message?.subject ?? '',
        body: message?.body ?? '',
        status: message?.status ?? 'draft',
        is_pinned: message?.is_pinned ? '1' : '0',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (isEdit) {
            form.patch(MessageController.update(message!.id).url, { onSuccess: onClose });
        } else {
            form.post(MessageController.store().url, { onSuccess: onClose });
        }
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'message-form', title: isEdit ? 'Edit Message' : 'New Message', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="msg-subject">Subject</Label>
                    <Input
                        id="msg-subject"
                        value={form.data.subject}
                        onChange={(e) => form.setData('subject', e.target.value)}
                        required
                    />
                    {form.errors.subject && <p className="text-destructive text-xs">{form.errors.subject}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="msg-body">Body</Label>
                    <Textarea
                        id="msg-body"
                        rows={5}
                        value={form.data.body}
                        onChange={(e) => form.setData('body', e.target.value)}
                    />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                        <Label>Status</Label>
                        <Select value={form.data.status} onValueChange={(v) => form.setData('status', v)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {messageStatuses.map((s) => (
                                    <SelectItem key={s.value} value={s.value}>
                                        {s.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Pin Message</Label>
                        <Select value={form.data.is_pinned} onValueChange={(v) => form.setData('is_pinned', v)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="0">No</SelectItem>
                                <SelectItem value="1">Yes</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        {isEdit ? 'Save Changes' : 'Create Message'}
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Messages Tab ─────────────────────────────────────────────────────────────

function MessagesTab({
    messages_list,
    messageStatuses,
}: {
    messages_list: MessageRow[] | undefined;
    messageStatuses: StatusOption[];
}) {
    const { canCreate, canUpdate, canDelete } = usePermissionContext();
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<MessageRow | null>(null);

    function openNew() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(message: MessageRow) {
        setEditing(message);
        setFormOpen(true);
    }

    function handleDelete(message: MessageRow) {
        if (!confirm(`Delete message "${message.subject}"?`)) return;
        router.delete(MessageController.destroy(message.id).url);
    }

    const columns: ColumnDefinition[] = [
        { name: 'pinned', label: '', type: 'text', width: '40px' },
        { name: 'subject', label: 'Subject', type: 'text' },
        { name: 'status', label: 'Status', type: 'badge', badgeColors: buildBadgeColors(messageStatuses) },
        { name: 'creator', label: 'From', type: 'text' },
        { name: 'sent_at', label: 'Sent', type: 'text' },
        ...(canUpdate || canDelete ? [{ name: '_actions', label: '', type: 'row_actions' as const, align: 'right' as const, width: '80px' }] : []),
    ];

    return (
        <Deferred data="messages_list" fallback={<TableSkeleton />}>
            {messages_list && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-sm">
                            {messages_list.length} message{messages_list.length !== 1 ? 's' : ''}
                        </p>
                        <CreateButton size="sm" onClick={openNew}>
                            <Plus className="mr-1.5 size-4" />
                            New Message
                        </CreateButton>
                    </div>
                    {messages_list.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No messages yet.</p>
                    ) : (
                        <Table
                            columns={columns}
                            data={asPaginatedData(
                                messages_list.map((m) => ({
                                    id: m.id,
                                    pinned: m.is_pinned ? '📌' : '',
                                    subject: m.subject,
                                    status: statusLabel(m.status, messageStatuses),
                                    creator: m.creator?.name ?? '—',
                                    sent_at: formatDateTime(m.sent_at),
                                    _actions: true,
                                    _onEdit: canUpdate ? () => openEdit(m) : undefined,
                                    _onDelete: canDelete ? () => handleDelete(m) : undefined,
                                })),
                            )}
                            selectedIds={[]}
                        />
                    )}
                    <MessageForm
                        key={editing?.id ?? 'new'}
                        open={(canCreate || canUpdate) && formOpen}
                        onClose={() => setFormOpen(false)}
                        message={editing}
                        messageStatuses={messageStatuses}
                    />
                </div>
            )}
        </Deferred>
    );
}

// ─── Announcement Form ────────────────────────────────────────────────────────

function AnnouncementForm({
    open,
    onClose,
    announcement,
    announcementStatuses,
}: {
    open: boolean;
    onClose: () => void;
    announcement: AnnouncementRow | null;
    announcementStatuses: StatusOption[];
}) {
    const isEdit = announcement !== null;
    const form = useForm({
        title: announcement?.title ?? '',
        content: announcement?.content ?? '',
        status: announcement?.status ?? 'draft',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (isEdit) {
            form.patch(AnnouncementController.update(announcement!.id).url, { onSuccess: onClose });
        } else {
            form.post(AnnouncementController.store().url, { onSuccess: onClose });
        }
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'announcement-form', title: isEdit ? 'Edit Announcement' : 'New Announcement', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="ann-title">Title</Label>
                    <Input
                        id="ann-title"
                        value={form.data.title}
                        onChange={(e) => form.setData('title', e.target.value)}
                        required
                    />
                    {form.errors.title && <p className="text-destructive text-xs">{form.errors.title}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="ann-content">Content</Label>
                    <Textarea
                        id="ann-content"
                        rows={6}
                        value={form.data.content}
                        onChange={(e) => form.setData('content', e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label>Status</Label>
                    <Select value={form.data.status} onValueChange={(v) => form.setData('status', v)}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {announcementStatuses.map((s) => (
                                <SelectItem key={s.value} value={s.value}>
                                    {s.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        {isEdit ? 'Save Changes' : 'Create Announcement'}
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Announcements Tab ────────────────────────────────────────────────────────

function AnnouncementsTab({
    announcements_list,
    announcementStatuses,
}: {
    announcements_list: AnnouncementRow[] | undefined;
    announcementStatuses: StatusOption[];
}) {
    const { canCreate, canUpdate, canDelete } = usePermissionContext();
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<AnnouncementRow | null>(null);

    function openNew() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(announcement: AnnouncementRow) {
        setEditing(announcement);
        setFormOpen(true);
    }

    function handleDelete(announcement: AnnouncementRow) {
        if (!confirm(`Delete announcement "${announcement.title}"?`)) return;
        router.delete(AnnouncementController.destroy(announcement.id).url);
    }

    const columns: ColumnDefinition[] = [
        { name: 'title', label: 'Title', type: 'text' },
        { name: 'status', label: 'Status', type: 'badge', badgeColors: buildBadgeColors(announcementStatuses) },
        { name: 'creator', label: 'By', type: 'text' },
        { name: 'published_at', label: 'Published', type: 'text' },
        ...(canUpdate || canDelete ? [{ name: '_actions', label: '', type: 'row_actions' as const, align: 'right' as const, width: '80px' }] : []),
    ];

    return (
        <Deferred data="announcements_list" fallback={<TableSkeleton />}>
            {announcements_list && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-sm">
                            {announcements_list.length} announcement{announcements_list.length !== 1 ? 's' : ''}
                        </p>
                        <CreateButton size="sm" onClick={openNew}>
                            <Plus className="mr-1.5 size-4" />
                            New Announcement
                        </CreateButton>
                    </div>
                    {announcements_list.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No announcements yet.</p>
                    ) : (
                        <Table
                            columns={columns}
                            data={asPaginatedData(
                                announcements_list.map((a) => ({
                                    id: a.id,
                                    title: a.title,
                                    status: statusLabel(a.status, announcementStatuses),
                                    creator: a.creator?.name ?? '—',
                                    published_at: formatDateTime(a.published_at),
                                    _actions: true,
                                    _onEdit: canUpdate ? () => openEdit(a) : undefined,
                                    _onDelete: canDelete ? () => handleDelete(a) : undefined,
                                })),
                            )}
                            selectedIds={[]}
                        />
                    )}
                    <AnnouncementForm
                        key={editing?.id ?? 'new'}
                        open={(canCreate || canUpdate) && formOpen}
                        onClose={() => setFormOpen(false)}
                        announcement={editing}
                        announcementStatuses={announcementStatuses}
                    />
                </div>
            )}
        </Deferred>
    );
}

// ─── Activity Tab ─────────────────────────────────────────────────────────────

function ActivityTab({
    overview,
    messageStatuses,
    announcementStatuses,
}: {
    overview: OverviewData | undefined;
    messageStatuses: StatusOption[];
    announcementStatuses: StatusOption[];
}) {
    return (
        <Deferred
            data="overview"
            fallback={
                <div className="flex flex-col gap-2">
                    {[...Array(6)].map((_, i) => (
                        <Skeleton key={i} className="h-14 rounded-xl" />
                    ))}
                </div>
            }
        >
            {overview && (
                <div className="flex flex-col gap-4">
                    <p className="text-muted-foreground text-sm">
                        {overview.recent_activity.length} recent item{overview.recent_activity.length !== 1 ? 's' : ''}
                    </p>
                    {overview.recent_activity.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No activity yet.</p>
                    ) : (
                        <div className="flex flex-col gap-2">
                            {overview.recent_activity.map((item) => {
                                const statuses = item.type === 'message' ? messageStatuses : announcementStatuses;
                                const label = statusLabel(item.status, statuses);
                                const statusOpt = statuses.find((s) => s.value === item.status);
                                return (
                                    <div key={`${item.type}-${item.id}`} className="flex items-center gap-3 rounded-lg border px-4 py-3">
                                        <span className="text-muted-foreground">
                                            {item.type === 'message' ? (
                                                <MessageSquare className="size-4" />
                                            ) : (
                                                <Megaphone className="size-4" />
                                            )}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium">{item.title}</p>
                                            <p className="text-muted-foreground text-xs">
                                                {item.type === 'message' ? 'Message' : 'Announcement'} &middot; {item.creator ?? 'Unknown'} &middot; {formatDateTime(item.created_at)}
                                            </p>
                                        </div>
                                        {statusOpt && (
                                            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${colorClass(statusOpt.color)}`}>
                                                {label}
                                            </span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </Deferred>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Communication({
    tabs,
    message_statuses,
    announcement_statuses,
    overview,
    messages_list,
    announcements_list,
    readOnly,
}: Props) {
    return (
        <PermissionProvider readOnly={readOnly}>
            <ToolLayout
                title="Communication"
                description="Team and client communication — messages, announcements, and updates."
                icon={<Activity className="size-6" />}
                tabs={tabs}
            >
                {(active) => (
                    <>
                        {active === 'overview' && (
                            <OverviewTab overview={overview} messageStatuses={message_statuses} announcementStatuses={announcement_statuses} />
                        )}
                        {active === 'messages' && (
                            <MessagesTab messages_list={messages_list} messageStatuses={message_statuses} />
                        )}
                        {active === 'announcements' && (
                            <AnnouncementsTab announcements_list={announcements_list} announcementStatuses={announcement_statuses} />
                        )}
                        {active === 'activity' && (
                            <ActivityTab overview={overview} messageStatuses={message_statuses} announcementStatuses={announcement_statuses} />
                        )}
                    </>
                )}
            </ToolLayout>
        </PermissionProvider>
    );
}
