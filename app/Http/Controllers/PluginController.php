<?php

namespace App\Http\Controllers;

use App\Enums\Plugin;
use App\Enums\Priority;
use App\Enums\ProjectStatus;
use App\Enums\TaskStatus;
use App\Models\Project;
use App\Models\Task;
use App\Models\Workspace;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PluginController extends Controller
{
    public function projectManagement(Request $request): Response
    {
        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        return Inertia::render('plugins/project-management', [
            'tabs' => $this->tabs($request, Plugin::ProjectManagement),

            'overview' => Inertia::defer(function () use ($workspaceId) {
                $projects = Project::query()->forWorkspace($workspaceId);
                $tasks = Task::query()->forWorkspace($workspaceId);

                return [
                    'total_projects' => (clone $projects)->count(),
                    'active_projects' => (clone $projects)->where('status', 'active')->count(),
                    'total_tasks' => (clone $tasks)->count(),
                    'tasks_done_this_week' => (clone $tasks)
                        ->where('status', TaskStatus::Done)
                        ->whereBetween('updated_at', [now()->startOfWeek(), now()->endOfWeek()])
                        ->count(),
                    'overdue_tasks' => (clone $tasks)
                        ->whereNotIn('status', [TaskStatus::Done, TaskStatus::Cancelled])
                        ->whereNotNull('due_date')
                        ->where('due_date', '<', now()->toDateString())
                        ->count(),
                    'recent_projects' => Project::query()
                        ->forWorkspace($workspaceId)
                        ->with('creator:id,name')
                        ->withCount('tasks')
                        ->latest()
                        ->limit(5)
                        ->get()
                        ->map(fn (Project $p) => [
                            'id' => $p->id,
                            'name' => $p->name,
                            'status' => $p->status,
                            'priority' => $p->priority,
                            'tasks_count' => $p->tasks_count,
                            'due_date' => $p->due_date?->toDateString(),
                        ]),
                ];
            }),

            'projects' => Inertia::defer(function () use ($workspaceId) {
                return Project::query()
                    ->forWorkspace($workspaceId)
                    ->with('creator:id,name')
                    ->withCount(['tasks', 'tasks as done_tasks_count' => fn ($q) => $q->where('status', TaskStatus::Done)])
                    ->latest()
                    ->get()
                    ->map(fn (Project $p) => [
                        'id' => $p->id,
                        'name' => $p->name,
                        'description' => $p->description,
                        'status' => $p->status,
                        'priority' => $p->priority,
                        'start_date' => $p->start_date?->toDateString(),
                        'due_date' => $p->due_date?->toDateString(),
                        'tasks_count' => $p->tasks_count,
                        'done_tasks_count' => $p->done_tasks_count,
                        'creator' => ['id' => $p->creator?->id, 'name' => $p->creator?->name],
                    ]);
            }),

            'tasks' => Inertia::defer(function () use ($workspaceId) {
                $tasks = Task::query()
                    ->forWorkspace($workspaceId)
                    ->with(['assignee:id,name', 'project:id,name'])
                    ->orderBy('sort_order')
                    ->get()
                    ->map(fn (Task $t) => [
                        'id' => $t->id,
                        'project_id' => $t->project_id,
                        'project_name' => $t->project?->name,
                        'title' => $t->title,
                        'description' => $t->description,
                        'status' => $t->status,
                        'priority' => $t->priority,
                        'due_date' => $t->due_date?->toDateString(),
                        'sort_order' => $t->sort_order,
                        'assignee' => $t->assignee ? ['id' => $t->assignee->id, 'name' => $t->assignee->name] : null,
                    ]);

                return collect(TaskStatus::cases())->mapWithKeys(
                    fn (TaskStatus $status) => [
                        $status->value => [
                            'label' => $status->label(),
                            'color' => $status->color(),
                            'tasks' => $tasks->where('status', $status)->values(),
                        ],
                    ]
                );
            }),

            'members' => Inertia::defer(function () use ($workspaceId) {
                $workspace = Workspace::with('users:id,name,email')->find($workspaceId);

                return $workspace?->users->map(fn ($u) => [
                    'id' => $u->id,
                    'name' => $u->name,
                    'email' => $u->email,
                ]) ?? [];
            }),

            'project_statuses' => collect(ProjectStatus::cases())->map(fn ($s) => [
                'value' => $s->value, 'label' => $s->label(), 'color' => $s->color(),
            ]),

            'task_statuses' => collect(TaskStatus::cases())->map(fn ($s) => [
                'value' => $s->value, 'label' => $s->label(), 'color' => $s->color(),
            ]),

            'priorities' => collect(Priority::cases())->map(fn ($p) => [
                'value' => $p->value, 'label' => $p->label(), 'color' => $p->color(),
            ]),
        ]);
    }

    public function crm(Request $request): Response
    {
        return Inertia::render('plugins/crm', [
            'tabs' => $this->tabs($request, Plugin::Crm),
        ]);
    }

    public function invoicing(Request $request): Response
    {
        return Inertia::render('plugins/invoicing', [
            'tabs' => $this->tabs($request, Plugin::Invoicing),
        ]);
    }

    public function teamManagement(Request $request): Response
    {
        return Inertia::render('plugins/team-management', [
            'tabs' => $this->tabs($request, Plugin::TeamManagement),
        ]);
    }

    public function fileManagement(Request $request): Response
    {
        return Inertia::render('plugins/file-management', [
            'tabs' => $this->tabs($request, Plugin::FileManagement),
        ]);
    }

    public function analytics(Request $request): Response
    {
        return Inertia::render('plugins/analytics', [
            'tabs' => $this->tabs($request, Plugin::Analytics),
        ]);
    }

    public function proposals(Request $request): Response
    {
        return Inertia::render('plugins/proposals', [
            'tabs' => $this->tabs($request, Plugin::Proposals),
        ]);
    }

    public function knowledgeBase(Request $request): Response
    {
        return Inertia::render('plugins/knowledge-base', [
            'tabs' => $this->tabs($request, Plugin::KnowledgeBase),
        ]);
    }

    /**
     * Resolve the configured tabs for a plugin within the current workspace context.
     *
     * @return array<int, array{key: string, label: string}>
     */
    private function tabs(Request $request, Plugin $plugin): array
    {
        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        if (! $workspaceId) {
            return $plugin->availableTabs();
        }

        $workspace = Workspace::find($workspaceId);

        if (! $workspace) {
            return $plugin->availableTabs();
        }

        return $workspace->pluginTabs($plugin);
    }
}
