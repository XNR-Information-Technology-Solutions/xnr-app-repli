import { Deferred, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Calendar,
    CheckCircle2,
    FolderKanban,
    LayoutDashboard,
    Loader2,
    Plus,
    X,
} from 'lucide-react';
import { useState } from 'react';
import ProjectController from '@/actions/App/Http/Controllers/ProjectManagement/ProjectController';
import TaskController from '@/actions/App/Http/Controllers/ProjectManagement/TaskController';
import { CreateButton, DeleteIconButton, PermissionProvider, usePermissionContext } from '@/components/permission-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { SidePanelGenerator } from '@/generators/side-panel';
import PluginLayout from '@/layouts/plugin-layout';
import type { TabDefinition } from '@/types';

// ─── Types ───────────────────────────────────────────────────────────────────

type StatusOption = { value: string; label: string; color: string };

type ProjectRow = {
    id: number;
    name: string;
    description: string | null;
    status: string;
    priority: string;
    start_date: string | null;
    due_date: string | null;
    tasks_count: number;
    done_tasks_count: number;
    creator: { id: number; name: string } | null;
};

type TaskRow = {
    id: number;
    project_id: number;
    project_name: string | null;
    title: string;
    description: string | null;
    status: string;
    priority: string;
    due_date: string | null;
    sort_order: number;
    assignee: { id: number; name: string } | null;
};

type KanbanColumn = {
    label: string;
    color: string;
    tasks: TaskRow[];
};

type OverviewData = {
    total_projects: number;
    active_projects: number;
    total_tasks: number;
    tasks_done_this_week: number;
    overdue_tasks: number;
    recent_projects: Array<{
        id: number;
        name: string;
        status: string;
        priority: string;
        tasks_count: number;
        due_date: string | null;
    }>;
};

type Member = { id: number; name: string; email: string };

type Props = {
    tabs: TabDefinition[];
    project_statuses: StatusOption[];
    task_statuses: StatusOption[];
    priorities: StatusOption[];
    overview?: OverviewData;
    projects?: ProjectRow[];
    tasks?: Record<string, KanbanColumn>;
    members?: Member[];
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
        orange: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
        purple: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
    };
    return map[color] ?? map['gray'];
}

function StatusBadge({ value, options }: { value: string; options: StatusOption[] }) {
    const opt = options.find((o) => o.value === value);
    if (!opt) return <span className="text-muted-foreground text-xs">{value}</span>;
    return (
        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${colorClass(opt.color)}`}>
            {opt.label}
        </span>
    );
}

function formatDate(date: string | null): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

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

function OverviewTab({
    overview,
    project_statuses,
    priorities,
}: {
    overview: OverviewData | undefined;
    project_statuses: StatusOption[];
    priorities: StatusOption[];
}) {
    return (
        <Deferred
            data="overview"
            fallback={
                <div className="flex flex-col gap-4">
                    <div className="grid gap-4 md:grid-cols-5">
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
                    <div className="grid gap-4 md:grid-cols-5">
                        <StatCard label="Total Projects" value={overview.total_projects} icon={<FolderKanban className="size-4" />} />
                        <StatCard label="Active Projects" value={overview.active_projects} icon={<LayoutDashboard className="size-4" />} />
                        <StatCard label="Total Tasks" value={overview.total_tasks} icon={<CheckCircle2 className="size-4" />} />
                        <StatCard label="Done This Week" value={overview.tasks_done_this_week} icon={<CheckCircle2 className="size-4" />} />
                        <StatCard label="Overdue Tasks" value={overview.overdue_tasks} icon={<AlertTriangle className="size-4" />} />
                    </div>

                    <div>
                        <h3 className="mb-3 text-sm font-medium">Recent Projects</h3>
                        {overview.recent_projects.length === 0 ? (
                            <p className="text-muted-foreground text-sm">No projects yet.</p>
                        ) : (
                            <div className="rounded-xl border">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b">
                                            <th className="px-4 py-2 text-left font-medium">Name</th>
                                            <th className="px-4 py-2 text-left font-medium">Status</th>
                                            <th className="px-4 py-2 text-left font-medium">Priority</th>
                                            <th className="px-4 py-2 text-left font-medium">Tasks</th>
                                            <th className="px-4 py-2 text-left font-medium">Due</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {overview.recent_projects.map((p) => (
                                            <tr key={p.id} className="border-b last:border-0">
                                                <td className="px-4 py-2 font-medium">{p.name}</td>
                                                <td className="px-4 py-2">
                                                    <StatusBadge value={p.status} options={project_statuses} />
                                                </td>
                                                <td className="px-4 py-2">
                                                    <StatusBadge value={p.priority} options={priorities} />
                                                </td>
                                                <td className="px-4 py-2">{p.tasks_count}</td>
                                                <td className="px-4 py-2 text-muted-foreground">{formatDate(p.due_date)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </Deferred>
    );
}

// ─── Project Form ─────────────────────────────────────────────────────────────

function ProjectForm({
    open,
    onClose,
    project,
    project_statuses,
    priorities,
}: {
    open: boolean;
    onClose: () => void;
    project: ProjectRow | null;
    project_statuses: StatusOption[];
    priorities: StatusOption[];
}) {
    const isEdit = project !== null;
    const form = useForm({
        name: project?.name ?? '',
        description: project?.description ?? '',
        status: project?.status ?? 'draft',
        priority: project?.priority ?? 'medium',
        start_date: project?.start_date ?? '',
        due_date: project?.due_date ?? '',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (isEdit) {
            form.patch(ProjectController.update(project!.id).url, { onSuccess: onClose });
        } else {
            form.post(ProjectController.store().url, { onSuccess: onClose });
        }
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'project-form', title: isEdit ? 'Edit Project' : 'New Project', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="proj-name">Name</Label>
                        <Input
                            id="proj-name"
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            required
                        />
                        {form.errors.name && <p className="text-destructive text-xs">{form.errors.name}</p>}
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="proj-desc">Description</Label>
                        <Textarea
                            id="proj-desc"
                            rows={3}
                            value={form.data.description}
                            onChange={(e) => form.setData('description', e.target.value)}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <Label>Status</Label>
                            <Select value={form.data.status} onValueChange={(v) => form.setData('status', v)}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {project_statuses.map((s) => (
                                        <SelectItem key={s.value} value={s.value}>
                                            {s.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Priority</Label>
                            <Select value={form.data.priority} onValueChange={(v) => form.setData('priority', v)}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {priorities.map((p) => (
                                        <SelectItem key={p.value} value={p.value}>
                                            {p.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="proj-start">Start Date</Label>
                            <Input
                                id="proj-start"
                                type="date"
                                value={form.data.start_date}
                                onChange={(e) => form.setData('start_date', e.target.value)}
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="proj-due">Due Date</Label>
                            <Input
                                id="proj-due"
                                type="date"
                                value={form.data.due_date}
                                onChange={(e) => form.setData('due_date', e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="submit" disabled={form.processing}>
                            {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                            {isEdit ? 'Save Changes' : 'Create Project'}
                        </Button>
                    </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Projects Tab ─────────────────────────────────────────────────────────────

function ProjectsTab({
    projects,
    project_statuses,
    priorities,
}: {
    projects: ProjectRow[] | undefined;
    project_statuses: StatusOption[];
    priorities: StatusOption[];
}) {
    const { canCreate, canUpdate, canDelete } = usePermissionContext();
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<ProjectRow | null>(null);

    function openNew() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(project: ProjectRow) {
        setEditing(project);
        setFormOpen(true);
    }

    function handleDelete(project: ProjectRow) {
        if (!confirm(`Delete project "${project.name}"? This will also delete all its tasks.`)) return;
        router.delete(ProjectController.destroy(project.id).url);
    }

    return (
        <Deferred
            data="projects"
            fallback={
                <div className="flex flex-col gap-2">
                    {[...Array(4)].map((_, i) => (
                        <Skeleton key={i} className="h-14 rounded-xl" />
                    ))}
                </div>
            }
        >
            {projects && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-sm">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
                        <CreateButton size="sm" onClick={openNew}>
                                <Plus className="mr-1.5 size-4" />
                                New Project
                            </CreateButton>
                    </div>

                    {projects.length === 0 ? (
                        <div className="flex min-h-[20vh] flex-col items-center justify-center rounded-xl border border-dashed gap-3">
                            <FolderKanban className="text-muted-foreground size-8" />
                            <p className="text-muted-foreground text-sm">
                                {!canCreate ? 'No projects yet.' : 'No projects yet. Create your first one.'}
                            </p>
                            <CreateButton size="sm" variant="outline" onClick={openNew}>
                                    <Plus className="mr-1.5 size-4" />
                                    New Project
                                </CreateButton>
                        </div>
                    ) : (
                        <div className="rounded-xl border">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b">
                                        <th className="px-4 py-2.5 text-left font-medium">Name</th>
                                        <th className="px-4 py-2.5 text-left font-medium">Status</th>
                                        <th className="px-4 py-2.5 text-left font-medium">Priority</th>
                                        <th className="px-4 py-2.5 text-left font-medium">Progress</th>
                                        <th className="px-4 py-2.5 text-left font-medium">Due</th>
                                        <th className="px-4 py-2.5 text-left font-medium">Creator</th>
                                        {canDelete && <th className="w-10 px-4 py-2.5"></th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {projects.map((p) => {
                                        const pct = p.tasks_count > 0 ? Math.round((p.done_tasks_count / p.tasks_count) * 100) : 0;
                                        return (
                                            <tr key={p.id} className="border-b last:border-0 hover:bg-muted/30">
                                                <td className="px-4 py-2.5">
                                                    {!canUpdate ? (
                                                        <span className="font-medium">{p.name}</span>
                                                    ) : (
                                                        <button
                                                            className="font-medium hover:underline"
                                                            onClick={() => openEdit(p)}
                                                        >
                                                            {p.name}
                                                        </button>
                                                    )}
                                                    {p.description && (
                                                        <p className="text-muted-foreground mt-0.5 line-clamp-1 text-xs">{p.description}</p>
                                                    )}
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    <StatusBadge value={p.status} options={project_statuses} />
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    <StatusBadge value={p.priority} options={priorities} />
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    <div className="flex items-center gap-2">
                                                        <div className="bg-muted h-1.5 w-20 rounded-full overflow-hidden">
                                                            <div
                                                                className="h-full bg-blue-500 rounded-full"
                                                                style={{ width: `${pct}%` }}
                                                            />
                                                        </div>
                                                        <span className="text-muted-foreground text-xs">{pct}%</span>
                                                    </div>
                                                </td>
                                                <td className="text-muted-foreground px-4 py-2.5">{formatDate(p.due_date)}</td>
                                                <td className="px-4 py-2.5">{p.creator?.name ?? '—'}</td>
                                                {canDelete && (
                                                    <td className="px-4 py-2.5">
                                                        <DeleteIconButton onClick={() => handleDelete(p)} />
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            <ProjectForm
                key={editing?.id ?? 'new'}
                open={(canCreate || canUpdate) && formOpen}
                onClose={() => setFormOpen(false)}
                project={editing}
                project_statuses={project_statuses}
                priorities={priorities}
            />
        </Deferred>
    );
}

// ─── Task Form ────────────────────────────────────────────────────────────────

function TaskForm({
    open,
    onClose,
    task,
    projects,
    task_statuses,
    priorities,
    members,
}: {
    open: boolean;
    onClose: () => void;
    task: TaskRow | null;
    projects: ProjectRow[];
    task_statuses: StatusOption[];
    priorities: StatusOption[];
    members: Member[];
}) {
    const isEdit = task !== null;
    const form = useForm({
        project_id: task?.project_id?.toString() ?? '',
        title: task?.title ?? '',
        description: task?.description ?? '',
        status: task?.status ?? 'todo',
        priority: task?.priority ?? 'medium',
        due_date: task?.due_date ?? '',
        assigned_to: task?.assignee?.id?.toString() ?? '',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (isEdit) {
            form.patch(TaskController.update(task!.id).url, { onSuccess: onClose });
        } else {
            form.post(TaskController.store().url, { onSuccess: onClose });
        }
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'task-form', title: isEdit ? 'Edit Task' : 'New Task', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                        <Label>Project</Label>
                        <Select value={form.data.project_id} onValueChange={(v) => form.setData('project_id', v)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select project..." />
                            </SelectTrigger>
                            <SelectContent>
                                {projects.map((p) => (
                                    <SelectItem key={p.id} value={p.id.toString()}>
                                        {p.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {form.errors.project_id && <p className="text-destructive text-xs">{form.errors.project_id}</p>}
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="task-title">Title</Label>
                        <Input
                            id="task-title"
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            required
                        />
                        {form.errors.title && <p className="text-destructive text-xs">{form.errors.title}</p>}
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="task-desc">Description</Label>
                        <Textarea
                            id="task-desc"
                            rows={3}
                            value={form.data.description}
                            onChange={(e) => form.setData('description', e.target.value)}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <Label>Status</Label>
                            <Select value={form.data.status} onValueChange={(v) => form.setData('status', v)}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {task_statuses.map((s) => (
                                        <SelectItem key={s.value} value={s.value}>
                                            {s.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Priority</Label>
                            <Select value={form.data.priority} onValueChange={(v) => form.setData('priority', v)}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {priorities.map((p) => (
                                        <SelectItem key={p.value} value={p.value}>
                                            {p.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="task-due">Due Date</Label>
                            <Input
                                id="task-due"
                                type="date"
                                value={form.data.due_date}
                                onChange={(e) => form.setData('due_date', e.target.value)}
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Assignee</Label>
                            <Select value={form.data.assigned_to} onValueChange={(v) => form.setData('assigned_to', v)}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Unassigned" />
                                </SelectTrigger>
                                <SelectContent>
                                    {members.map((m) => (
                                        <SelectItem key={m.id} value={m.id.toString()}>
                                            {m.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="submit" disabled={form.processing}>
                            {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                            {isEdit ? 'Save Changes' : 'Create Task'}
                        </Button>
                    </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Tasks Tab (Kanban) ───────────────────────────────────────────────────────

function TaskCard({
    task,
    priorities,
    onEdit,
}: {
    task: TaskRow;
    priorities: StatusOption[];
    onEdit: (task: TaskRow) => void;
}) {
    const { canUpdate, canDelete } = usePermissionContext();

    function handleDelete() {
        if (!confirm(`Delete task "${task.title}"?`)) return;
        router.delete(TaskController.destroy(task.id).url);
    }

    const isOverdue = task.due_date && task.status !== 'done' && task.status !== 'cancelled' && new Date(task.due_date) < new Date();

    return (
        <div
            className={`bg-card rounded-lg border p-3 transition-colors ${canUpdate ? 'cursor-pointer hover:border-blue-400/60' : ''}`}
            onClick={() => canUpdate && onEdit(task)}
        >
            <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium leading-snug">{task.title}</p>
                {canDelete && (
                    <button
                        className="text-muted-foreground hover:text-destructive mt-0.5 shrink-0"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleDelete();
                        }}
                    >
                        <X className="size-3.5" />
                    </button>
                )}
            </div>

            {task.project_name && (
                <p className="text-muted-foreground mt-1 text-xs">{task.project_name}</p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <StatusBadge value={task.priority} options={priorities} />
                {isOverdue && (
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900/40 dark:text-red-300">
                        <AlertTriangle className="size-3" />
                        Overdue
                    </span>
                )}
            </div>

            {(task.due_date || task.assignee) && (
                <div className="text-muted-foreground mt-2 flex items-center justify-between text-xs">
                    {task.due_date ? (
                        <span className="flex items-center gap-1">
                            <Calendar className="size-3" />
                            {formatDate(task.due_date)}
                        </span>
                    ) : (
                        <span />
                    )}
                    {task.assignee && (
                        <span className="bg-muted inline-flex size-5 items-center justify-center rounded-full text-xs font-medium">
                            {task.assignee.name[0].toUpperCase()}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}

function TasksTab({
    tasks,
    projects,
    task_statuses,
    priorities,
    members,
}: {
    tasks: Record<string, KanbanColumn> | undefined;
    projects: ProjectRow[] | undefined;
    task_statuses: StatusOption[];
    priorities: StatusOption[];
    members: Member[] | undefined;
}) {
    const { canCreate, canUpdate } = usePermissionContext();
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<TaskRow | null>(null);

    function openNew() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(task: TaskRow) {
        setEditing(task);
        setFormOpen(true);
    }

    return (
        <Deferred
            data={['tasks', 'projects', 'members']}
            fallback={
                <div className="flex gap-4 overflow-x-auto pb-2">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="flex w-64 shrink-0 flex-col gap-2">
                            <Skeleton className="h-7 rounded-lg" />
                            {[...Array(3)].map((_, j) => (
                                <Skeleton key={j} className="h-20 rounded-lg" />
                            ))}
                        </div>
                    ))}
                </div>
            }
        >
            {tasks && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-sm">
                            {Object.values(tasks).reduce((sum, col) => sum + col.tasks.length, 0)} tasks total
                        </p>
                        <CreateButton size="sm" onClick={openNew}>
                                <Plus className="mr-1.5 size-4" />
                                New Task
                            </CreateButton>
                    </div>

                    <div className="flex gap-4 overflow-x-auto pb-2">
                        {Object.entries(tasks).map(([statusKey, column]) => (
                            <div key={statusKey} className="flex w-64 shrink-0 flex-col gap-2">
                                <div className="flex items-center justify-between px-1">
                                    <div className="flex items-center gap-2">
                                        <span className={`h-2 w-2 rounded-full ${colorClass(column.color).split(' ')[0].replace('bg-', 'bg-')}`} />
                                        <span className="text-sm font-medium">{column.label}</span>
                                        <span className="text-muted-foreground text-xs">{column.tasks.length}</span>
                                    </div>
                                    {canCreate && (
                                        <button
                                            className="text-muted-foreground hover:text-foreground"
                                            onClick={() => {
                                                setEditing(null);
                                                setFormOpen(true);
                                            }}
                                        >
                                            <Plus className="size-4" />
                                        </button>
                                    )}
                                </div>

                                <div className="flex flex-col gap-2">
                                    {column.tasks.map((task) => (
                                        <TaskCard
                                            key={task.id}
                                            task={task}
                                            priorities={priorities}
                                            onEdit={openEdit}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {projects && members && (
                <TaskForm
                    key={editing?.id ?? 'new'}
                    open={(canCreate || canUpdate) && formOpen}
                    onClose={() => setFormOpen(false)}
                    task={editing}
                    projects={projects}
                    task_statuses={task_statuses}
                    priorities={priorities}
                    members={members}
                />
            )}
        </Deferred>
    );
}

// ─── Timeline Tab ─────────────────────────────────────────────────────────────

const STATUS_HEX: Record<string, string> = {
    gray: '#9ca3af',
    blue: '#3b82f6',
    yellow: '#eab308',
    green: '#22c55e',
    red: '#ef4444',
    orange: '#f97316',
    purple: '#a855f7',
};

function TimelineTab({
    projects,
    project_statuses,
}: {
    projects: ProjectRow[] | undefined;
    project_statuses: StatusOption[];
}) {
    return (
        <Deferred
            data="projects"
            fallback={
                <div className="flex flex-col gap-2">
                    {[...Array(5)].map((_, i) => (
                        <Skeleton key={i} className="h-12 rounded-lg" />
                    ))}
                </div>
            }
        >
            {projects && (
                <div className="flex flex-col gap-4">
                    {projects.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No projects to display.</p>
                    ) : (
                        <GanttChart projects={projects} project_statuses={project_statuses} />
                    )}
                </div>
            )}
        </Deferred>
    );
}

function GanttChart({ projects, project_statuses }: { projects: ProjectRow[]; project_statuses: StatusOption[] }) {
    const [tooltip, setTooltip] = useState<{ x: number; y: number; project: ProjectRow } | null>(null);

    const datedProjects = projects.filter((p) => p.start_date || p.due_date);
    if (datedProjects.length === 0) {
        return <p className="text-muted-foreground text-sm">No projects have date ranges set.</p>;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Compute range — pad 2 weeks on each side for breathing room
    const allDates = datedProjects.flatMap((p) =>
        [p.start_date, p.due_date].filter(Boolean).map((d) => new Date(d!)),
    );
    const rawMin = new Date(Math.min(...allDates.map((d) => d.getTime())));
    const rawMax = new Date(Math.max(...allDates.map((d) => d.getTime())));
    const rangeStart = new Date(rawMin);
    rangeStart.setDate(rangeStart.getDate() - 14);
    rangeStart.setDate(1); // snap to month start

    const rangeEnd = new Date(rawMax);
    rangeEnd.setDate(rangeEnd.getDate() + 14);
    rangeEnd.setMonth(rangeEnd.getMonth() + 1, 0); // snap to month end

    const totalMs = rangeEnd.getTime() - rangeStart.getTime();

    // Build month header ticks
    const months: { label: string; leftPct: number; widthPct: number }[] = [];
    const cursor = new Date(rangeStart);
    cursor.setDate(1);
    while (cursor <= rangeEnd) {
        const monthStart = new Date(cursor);
        const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
        const clampedStart = monthStart < rangeStart ? rangeStart : monthStart;
        const clampedEnd = monthEnd > rangeEnd ? rangeEnd : monthEnd;
        const leftPct = ((clampedStart.getTime() - rangeStart.getTime()) / totalMs) * 100;
        const widthPct = ((clampedEnd.getTime() - clampedStart.getTime()) / totalMs) * 100;
        months.push({
            label: cursor.toLocaleDateString(undefined, { month: 'short', year: '2-digit' }),
            leftPct,
            widthPct,
        });
        cursor.setMonth(cursor.getMonth() + 1);
    }

    const todayPct = ((today.getTime() - rangeStart.getTime()) / totalMs) * 100;
    const showToday = todayPct >= 0 && todayPct <= 100;

    function barStyle(p: ProjectRow) {
        const start = p.start_date ? new Date(p.start_date) : today;
        const end = p.due_date ? new Date(p.due_date) : start;
        const leftPct = ((start.getTime() - rangeStart.getTime()) / totalMs) * 100;
        const widthPct = Math.max(((end.getTime() - start.getTime()) / totalMs) * 100, 0.5);
        const progressPct = p.tasks_count > 0 ? Math.round((p.done_tasks_count / p.tasks_count) * 100) : 0;
        const opt = project_statuses.find((s) => s.value === p.status);
        const color = STATUS_HEX[opt?.color ?? 'gray'] ?? STATUS_HEX['gray'];
        return { leftPct, widthPct, progressPct, color };
    }

    return (
        <div className="rounded-xl border overflow-hidden">
            {/* Month header */}
            <div className="flex border-b bg-muted/40">
                <div className="w-52 shrink-0 border-r px-4 py-2 text-xs font-medium text-muted-foreground">Project</div>
                <div className="relative flex-1 h-8">
                    {months.map((m, i) => (
                        <div
                            key={i}
                            className="absolute top-0 h-full border-r border-border/50 flex items-center px-2"
                            style={{ left: `${m.leftPct}%`, width: `${m.widthPct}%` }}
                        >
                            <span className="text-xs text-muted-foreground truncate">{m.label}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Rows */}
            <div className="divide-y">
                {datedProjects.map((p) => {
                    const { leftPct, widthPct, progressPct, color } = barStyle(p);

                    return (
                        <div key={p.id} className="flex items-center hover:bg-muted/20 transition-colors">
                            {/* Left label */}
                            <div className="w-52 shrink-0 border-r px-4 py-3">
                                <p className="text-sm font-medium truncate">{p.name}</p>
                                <StatusBadge value={p.status} options={project_statuses} />
                            </div>

                            {/* Bar area */}
                            <div className="relative flex-1 h-12">
                                {/* Month grid lines */}
                                {months.map((m, i) => (
                                    <div
                                        key={i}
                                        className="absolute top-0 h-full border-r border-border/30"
                                        style={{ left: `${m.leftPct + m.widthPct}%` }}
                                    />
                                ))}

                                {/* Today line */}
                                {showToday && (
                                    <div
                                        className="absolute top-0 h-full w-px bg-red-400/70 z-10"
                                        style={{ left: `${todayPct}%` }}
                                    />
                                )}

                                {/* Bar */}
                                <div
                                    className="absolute top-1/2 -translate-y-1/2 h-6 rounded-md overflow-hidden cursor-pointer"
                                    style={{
                                        left: `${leftPct}%`,
                                        width: `${widthPct}%`,
                                        backgroundColor: `${color}30`,
                                        border: `1.5px solid ${color}80`,
                                    }}
                                    onMouseEnter={(e) => {
                                        const rect = (e.currentTarget.closest('.relative') as HTMLElement).getBoundingClientRect();
                                        setTooltip({ x: e.clientX - rect.left, y: e.clientY - rect.top, project: p });
                                    }}
                                    onMouseLeave={() => setTooltip(null)}
                                >
                                    {/* Progress fill */}
                                    <div
                                        className="h-full rounded-l-md transition-all"
                                        style={{ width: `${progressPct}%`, backgroundColor: `${color}80` }}
                                    />
                                    {/* Label inside bar */}
                                    {widthPct > 8 && (
                                        <span
                                            className="absolute inset-0 flex items-center px-2 text-xs font-medium truncate"
                                            style={{ color }}
                                        >
                                            {progressPct}%
                                        </span>
                                    )}
                                </div>

                                {/* Inline tooltip */}
                                {tooltip?.project.id === p.id && (
                                    <div
                                        className="absolute z-20 rounded-lg border bg-popover px-3 py-2 text-xs shadow-md pointer-events-none"
                                        style={{ left: Math.min(tooltip.x + 12, 80) + '%', top: '50%', transform: 'translateY(-50%)' }}
                                    >
                                        <p className="font-semibold">{p.name}</p>
                                        <p className="text-muted-foreground mt-0.5">
                                            {formatDate(p.start_date)} → {formatDate(p.due_date)}
                                        </p>
                                        <p className="text-muted-foreground">
                                            {p.done_tasks_count}/{p.tasks_count} tasks done ({progressPct}%)
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Legend */}
            {showToday && (
                <div className="flex items-center gap-2 border-t px-4 py-2 text-xs text-muted-foreground">
                    <span className="inline-block h-3 w-0.5 bg-red-400/70" />
                    Today
                </div>
            )}
        </div>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProjectManagement({
    tabs,
    project_statuses,
    task_statuses,
    priorities,
    overview,
    projects,
    tasks,
    members,
    readOnly,
}: Props) {
    function renderTab(active: string) {
        if (active === 'overview') {
            return (
                <OverviewTab
                    overview={overview}
                    project_statuses={project_statuses}
                    priorities={priorities}
                />
            );
        }
        if (active === 'projects') {
            return (
                <ProjectsTab
                    projects={projects}
                    project_statuses={project_statuses}
                    priorities={priorities}
                />
            );
        }
        if (active === 'tasks') {
            return (
                <TasksTab
                    tasks={tasks}
                    projects={projects}
                    task_statuses={task_statuses}
                    priorities={priorities}
                    members={members}
                />
            );
        }
        if (active === 'timeline') {
            return (
                <TimelineTab
                    projects={projects}
                    project_statuses={project_statuses}
                />
            );
        }
        return null;
    }

    return (
        <PermissionProvider readOnly={readOnly}>
            <PluginLayout
                title="Project Management"
                description="Project and task management with team collaboration tools."
                icon={<LayoutDashboard className="size-6" />}
                tabs={tabs}
            >
                {renderTab}
            </PluginLayout>
        </PermissionProvider>
    );
}
