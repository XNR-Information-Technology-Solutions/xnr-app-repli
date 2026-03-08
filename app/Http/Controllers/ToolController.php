<?php

namespace App\Http\Controllers;

use App\Enums\ActionItemStatus;
use App\Enums\AnnouncementStatus;
use App\Enums\ContractStatus;
use App\Enums\ExpenseStatus;
use App\Enums\InvoiceStatus;
use App\Enums\MessageStatus;
use App\Enums\PaymentMethod;
use App\Enums\Priority;
use App\Enums\ProjectStatus;
use App\Enums\ProposalStatus;
use App\Enums\TaskStatus;
use App\Enums\Tool;
use App\Models\ActionItem;
use App\Models\Announcement;
use App\Models\Contract;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\Invoice;
use App\Models\Meeting;
use App\Models\MeetingNote;
use App\Models\Message;
use App\Models\Payment;
use App\Models\Project;
use App\Models\Proposal;
use App\Models\ProposalTemplate;
use App\Models\Task;
use App\Models\TimeEntry;
use App\Models\Workspace;
use App\Models\WorkspaceFile;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ToolController extends Controller
{
    public function projectManagement(Request $request): Response
    {
        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        return Inertia::render('tools/project-management', [
            'tabs' => $this->tabs($request, Tool::ProjectManagement),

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

    public function meetings(Request $request): Response
    {
        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        return Inertia::render('tools/meetings', [
            'tabs' => $this->tabs($request, Tool::Meetings),

            'action_item_statuses' => collect(ActionItemStatus::cases())->map(fn ($s) => [
                'value' => $s->value, 'label' => $s->label(), 'color' => $s->color(),
            ]),

            'overview' => Inertia::defer(function () use ($workspaceId) {
                $weekStart = now()->startOfWeek()->toDateTimeString();
                $weekEnd = now()->endOfWeek()->toDateTimeString();

                return [
                    'total_meetings' => Meeting::query()->forWorkspace($workspaceId)->count(),
                    'upcoming_this_week' => Meeting::query()
                        ->forWorkspace($workspaceId)
                        ->whereBetween('scheduled_at', [$weekStart, $weekEnd])
                        ->count(),
                    'total_notes' => MeetingNote::query()->forWorkspace($workspaceId)->count(),
                    'open_action_items' => ActionItem::query()
                        ->forWorkspace($workspaceId)
                        ->where('status', '!=', ActionItemStatus::Done->value)
                        ->count(),
                    'recent_meetings' => Meeting::query()
                        ->forWorkspace($workspaceId)
                        ->with('creator:id,name')
                        ->withCount(['notes', 'actionItems'])
                        ->orderByDesc('scheduled_at')
                        ->limit(5)
                        ->get()
                        ->map(fn (Meeting $m) => [
                            'id' => $m->id,
                            'title' => $m->title,
                            'scheduled_at' => $m->scheduled_at?->toIso8601String(),
                            'duration_minutes' => $m->duration_minutes,
                            'notes_count' => $m->notes_count,
                            'action_items_count' => $m->action_items_count,
                        ]),
                ];
            }),

            'meetings_list' => Inertia::defer(function () use ($workspaceId) {
                return Meeting::query()
                    ->forWorkspace($workspaceId)
                    ->with('creator:id,name')
                    ->withCount(['notes', 'actionItems'])
                    ->orderByDesc('scheduled_at')
                    ->get()
                    ->map(fn (Meeting $m) => [
                        'id' => $m->id,
                        'title' => $m->title,
                        'description' => $m->description,
                        'scheduled_at' => $m->scheduled_at?->toIso8601String(),
                        'duration_minutes' => $m->duration_minutes,
                        'notes_count' => $m->notes_count,
                        'action_items_count' => $m->action_items_count,
                        'creator' => ['id' => $m->creator?->id, 'name' => $m->creator?->name],
                    ]);
            }),

            'notes_list' => Inertia::defer(function () use ($workspaceId) {
                return MeetingNote::query()
                    ->forWorkspace($workspaceId)
                    ->with(['creator:id,name', 'meeting:id,title'])
                    ->latest()
                    ->get()
                    ->map(fn (MeetingNote $n) => [
                        'id' => $n->id,
                        'meeting_id' => $n->meeting_id,
                        'meeting_title' => $n->meeting?->title,
                        'title' => $n->title,
                        'content' => $n->content,
                        'created_at' => $n->created_at?->toIso8601String(),
                        'creator' => ['id' => $n->creator?->id, 'name' => $n->creator?->name],
                    ]);
            }),

            'action_items_list' => Inertia::defer(function () use ($workspaceId) {
                return ActionItem::query()
                    ->forWorkspace($workspaceId)
                    ->with(['creator:id,name', 'assignee:id,name', 'meeting:id,title'])
                    ->latest()
                    ->get()
                    ->map(fn (ActionItem $a) => [
                        'id' => $a->id,
                        'meeting_id' => $a->meeting_id,
                        'meeting_title' => $a->meeting?->title,
                        'title' => $a->title,
                        'description' => $a->description,
                        'status' => $a->status->value,
                        'due_date' => $a->due_date?->toDateString(),
                        'completed_at' => $a->completed_at?->toIso8601String(),
                        'assignee' => $a->assignee ? ['id' => $a->assignee->id, 'name' => $a->assignee->name] : null,
                        'creator' => ['id' => $a->creator?->id, 'name' => $a->creator?->name],
                    ]);
            }),

            'members' => Inertia::defer(function () use ($workspaceId) {
                $workspace = Workspace::with('users:id,name,email')->find($workspaceId);

                return $workspace?->users->map(fn ($u) => [
                    'id' => $u->id,
                    'name' => $u->name,
                ]) ?? [];
            }),

            'meetings_for_select' => Inertia::defer(function () use ($workspaceId) {
                return Meeting::query()
                    ->forWorkspace($workspaceId)
                    ->orderByDesc('scheduled_at')
                    ->get()
                    ->map(fn (Meeting $m) => [
                        'id' => $m->id,
                        'title' => $m->title,
                    ]);
            }),
        ]);
    }

    public function invoicing(Request $request): Response
    {
        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        return Inertia::render('tools/invoicing', [
            'tabs' => $this->tabs($request, Tool::Invoicing),

            'payment_methods' => collect(PaymentMethod::cases())->map(fn ($m) => [
                'value' => $m->value, 'label' => $m->label(),
            ]),

            'overview' => Inertia::defer(function () use ($workspaceId) {
                $invoices = Invoice::query()->forWorkspace($workspaceId);

                $totalRevenue = (clone $invoices)->where('status', InvoiceStatus::Paid)->sum('total');
                $outstanding = (clone $invoices)
                    ->whereIn('status', [InvoiceStatus::Sent, InvoiceStatus::Partial, InvoiceStatus::Overdue])
                    ->sum('amount_due');
                $overdueCount = (clone $invoices)->where('status', InvoiceStatus::Overdue)->count();
                $draftCount = (clone $invoices)->where('status', InvoiceStatus::Draft)->count();

                $recent = Invoice::query()
                    ->forWorkspace($workspaceId)
                    ->with('creator:id,name')
                    ->latest()
                    ->limit(5)
                    ->get()
                    ->map(fn (Invoice $inv) => [
                        'id' => $inv->id,
                        'slug' => $inv->slug,
                        'number' => $inv->number,
                        'title' => $inv->title,
                        'status' => [
                            'value' => $inv->status->value,
                            'label' => $inv->status->label(),
                            'color' => $inv->status->color(),
                        ],
                        'total' => $inv->total,
                        'amount_due' => $inv->amount_due,
                        'currency' => $inv->currency,
                        'due_date' => $inv->due_date?->toDateString(),
                        'issued_date' => $inv->issued_date->toDateString(),
                    ]);

                return [
                    'total_revenue' => $totalRevenue,
                    'outstanding' => $outstanding,
                    'overdue_count' => $overdueCount,
                    'draft_count' => $draftCount,
                    'recent_invoices' => $recent,
                ];
            }),

            'invoices_list' => Inertia::defer(fn () => Invoice::query()
                ->forWorkspace($workspaceId)
                ->with(['creator:id,name', 'project:id,name'])
                ->withCount('payments')
                ->latest()
                ->get()
                ->map(fn (Invoice $inv) => [
                    'id' => $inv->id,
                    'slug' => $inv->slug,
                    'number' => $inv->number,
                    'title' => $inv->title,
                    'description' => $inv->description,
                    'currency' => $inv->currency,
                    'subtotal' => $inv->subtotal,
                    'tax_rate' => $inv->tax_rate,
                    'tax_amount' => $inv->tax_amount,
                    'discount_amount' => $inv->discount_amount,
                    'total' => $inv->total,
                    'amount_paid' => $inv->amount_paid,
                    'amount_due' => $inv->amount_due,
                    'status' => [
                        'value' => $inv->status->value,
                        'label' => $inv->status->label(),
                        'color' => $inv->status->color(),
                    ],
                    'issued_date' => $inv->issued_date->toDateString(),
                    'due_date' => $inv->due_date?->toDateString(),
                    'sent_at' => $inv->sent_at?->toIso8601String(),
                    'paid_at' => $inv->paid_at?->toIso8601String(),
                    'notes' => $inv->notes,
                    'project_id' => $inv->project_id,
                    'project' => $inv->project ? ['id' => $inv->project->id, 'name' => $inv->project->name] : null,
                    'creator' => $inv->creator ? ['id' => $inv->creator->id, 'name' => $inv->creator->name] : null,
                    'payments_count' => $inv->payments_count,
                ])
            ),

            'payments_list' => Inertia::defer(fn () => Payment::query()
                ->forWorkspace($workspaceId)
                ->with(['invoice:id,slug,number,title', 'recorder:id,name'])
                ->orderByDesc('paid_at')
                ->get()
                ->map(fn (Payment $p) => [
                    'id' => $p->id,
                    'slug' => $p->slug,
                    'invoice_id' => $p->invoice_id,
                    'invoice' => $p->invoice ? [
                        'id' => $p->invoice->id,
                        'slug' => $p->invoice->slug,
                        'number' => $p->invoice->number,
                        'title' => $p->invoice->title,
                    ] : null,
                    'amount' => $p->amount,
                    'currency' => $p->currency,
                    'method' => $p->method ? ['value' => $p->method->value, 'label' => $p->method->label()] : null,
                    'reference' => $p->reference,
                    'paid_at' => $p->paid_at?->toDateString(),
                    'notes' => $p->notes,
                    'recorder' => $p->recorder ? ['id' => $p->recorder->id, 'name' => $p->recorder->name] : null,
                ])
            ),
        ]);
    }

    public function timeTracking(Request $request): Response
    {
        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        $filters = $request->query('filter', []);
        $entryPeriod = $filters['period'] ?? 'all';
        $entryMonth = $filters['month'] ?? now()->format('Y-m');

        return Inertia::render('tools/time-tracking', [
            'tabs' => $this->tabs($request, Tool::TimeTracking),

            'entry_filters' => [
                'period' => $entryPeriod,
                'month' => $entryMonth,
            ],

            'overview' => Inertia::defer(function () use ($workspaceId) {
                $weekStart = Carbon::now()->startOfWeek();
                $weekEnd = Carbon::now()->endOfWeek();

                $weekEntries = TimeEntry::query()
                    ->forWorkspace($workspaceId)
                    ->completed()
                    ->whereBetween('date', [$weekStart->toDateString(), $weekEnd->toDateString()]);

                $totalSecondsThisWeek = (clone $weekEntries)->sum('duration_seconds');
                $billableSecondsThisWeek = (clone $weekEntries)->where('billable', true)->sum('duration_seconds');

                $runningCount = TimeEntry::query()
                    ->forWorkspace($workspaceId)
                    ->running()
                    ->count();

                $membersLoggedThisWeek = (clone $weekEntries)
                    ->distinct('user_id')
                    ->count('user_id');

                $recentEntries = TimeEntry::query()
                    ->forWorkspace($workspaceId)
                    ->with(['user:id,name', 'project:id,name'])
                    ->latest('date')
                    ->latest('started_at')
                    ->limit(10)
                    ->get()
                    ->map(fn (TimeEntry $e) => [
                        'id' => $e->id,
                        'description' => $e->description,
                        'user' => ['id' => $e->user?->id, 'name' => $e->user?->name],
                        'project' => $e->project ? ['id' => $e->project->id, 'name' => $e->project->name] : null,
                        'date' => $e->date?->toDateString(),
                        'started_at' => $e->started_at?->toIso8601String(),
                        'ended_at' => $e->ended_at?->toIso8601String(),
                        'duration_seconds' => $e->duration_seconds,
                        'billable' => $e->billable,
                        'invoiced' => $e->invoiced,
                    ]);

                return [
                    'total_seconds_this_week' => $totalSecondsThisWeek,
                    'billable_seconds_this_week' => $billableSecondsThisWeek,
                    'running_count' => $runningCount,
                    'members_logged_this_week' => $membersLoggedThisWeek,
                    'recent_entries' => $recentEntries,
                ];
            }),

            'entries' => Inertia::defer(function () use ($workspaceId, $entryPeriod, $entryMonth) {
                $query = TimeEntry::query()
                    ->forWorkspace($workspaceId)
                    ->with(['user:id,name', 'project:id,name'])
                    ->latest('date')
                    ->latest('started_at');

                // Running timers are always shown; period filter applies only to completed entries.
                if ($entryPeriod !== 'all') {
                    $query->where(function ($q) use ($entryPeriod, $entryMonth) {
                        $q->whereNull('ended_at');

                        if ($entryPeriod === 'today') {
                            $q->orWhereDate('date', today());
                        } elseif ($entryPeriod === 'week') {
                            $q->orWhereBetween('date', [
                                Carbon::now()->startOfWeek()->toDateString(),
                                Carbon::now()->endOfWeek()->toDateString(),
                            ]);
                        } elseif ($entryPeriod === 'month') {
                            [$year, $mon] = explode('-', $entryMonth);
                            $q->orWhere(function ($inner) use ($year, $mon) {
                                $inner->whereYear('date', $year)->whereMonth('date', $mon);
                            });
                        }
                    });
                }

                return $query->get()->map(fn (TimeEntry $e) => [
                    'id' => $e->id,
                    'description' => $e->description,
                    'user' => ['id' => $e->user?->id, 'name' => $e->user?->name],
                    'project' => $e->project ? ['id' => $e->project->id, 'name' => $e->project->name] : null,
                    'date' => $e->date?->toDateString(),
                    'started_at' => $e->started_at?->toIso8601String(),
                    'ended_at' => $e->ended_at?->toIso8601String(),
                    'duration_seconds' => $e->duration_seconds,
                    'billable' => $e->billable,
                    'invoiced' => $e->invoiced,
                ]);
            }),

            'timesheets' => Inertia::defer(function () use ($workspaceId, $request) {
                $weekOffset = (int) $request->query('week', 0);
                $weekStart = Carbon::now()->startOfWeek()->addWeeks($weekOffset);
                $weekEnd = $weekStart->copy()->endOfWeek();

                $entries = TimeEntry::query()
                    ->forWorkspace($workspaceId)
                    ->completed()
                    ->whereBetween('date', [$weekStart->toDateString(), $weekEnd->toDateString()])
                    ->with(['user:id,name'])
                    ->get();

                $days = collect(range(0, 6))->map(
                    fn (int $i) => $weekStart->copy()->addDays($i)->toDateString()
                );

                $rows = $entries
                    ->groupBy(fn (TimeEntry $e) => $e->user_id)
                    ->map(function ($userEntries) use ($days) {
                        $first = $userEntries->first();

                        return [
                            'user' => ['id' => $first->user?->id, 'name' => $first->user?->name],
                            'days' => $days->mapWithKeys(fn (string $date) => [
                                $date => $userEntries
                                    ->filter(fn (TimeEntry $e) => $e->date->toDateString() === $date)
                                    ->sum('duration_seconds'),
                            ])->toArray(),
                            'total' => $userEntries->sum('duration_seconds'),
                        ];
                    })
                    ->values();

                return [
                    'week_start' => $weekStart->toDateString(),
                    'week_end' => $weekEnd->toDateString(),
                    'days' => $days->values(),
                    'rows' => $rows,
                ];
            }),

            'reports' => Inertia::defer(function () use ($workspaceId) {
                $entries = TimeEntry::query()
                    ->forWorkspace($workspaceId)
                    ->completed()
                    ->with(['user:id,name', 'project:id,name'])
                    ->get();

                $byProject = $entries
                    ->groupBy(fn (TimeEntry $e) => $e->project_id ?? '__no_project__')
                    ->map(function ($group) {
                        $first = $group->first();

                        return [
                            'project' => $first->project
                                ? ['id' => $first->project->id, 'name' => $first->project->name]
                                : null,
                            'total_seconds' => $group->sum('duration_seconds'),
                            'billable_seconds' => $group->where('billable', true)->sum('duration_seconds'),
                        ];
                    })
                    ->values();

                $byMember = $entries
                    ->groupBy(fn (TimeEntry $e) => $e->user_id)
                    ->map(function ($group) {
                        $first = $group->first();

                        return [
                            'user' => ['id' => $first->user?->id, 'name' => $first->user?->name],
                            'total_seconds' => $group->sum('duration_seconds'),
                            'billable_seconds' => $group->where('billable', true)->sum('duration_seconds'),
                        ];
                    })
                    ->values();

                return [
                    'by_project' => $byProject,
                    'by_member' => $byMember,
                ];
            }),

            'billing' => Inertia::defer(function () use ($workspaceId) {
                return TimeEntry::query()
                    ->forWorkspace($workspaceId)
                    ->completed()
                    ->where('billable', true)
                    ->where('invoiced', false)
                    ->with(['user:id,name', 'project:id,name'])
                    ->latest('date')
                    ->get()
                    ->map(fn (TimeEntry $e) => [
                        'id' => $e->id,
                        'description' => $e->description,
                        'user' => ['id' => $e->user?->id, 'name' => $e->user?->name],
                        'project' => $e->project ? ['id' => $e->project->id, 'name' => $e->project->name] : null,
                        'date' => $e->date?->toDateString(),
                        'duration_seconds' => $e->duration_seconds,
                        'billable' => true,
                        'invoiced' => false,
                    ]);
            }),

            'projects' => Inertia::defer(function () use ($workspaceId) {
                return Project::query()
                    ->forWorkspace($workspaceId)
                    ->orderBy('name')
                    ->get()
                    ->map(fn (Project $p) => ['id' => $p->id, 'name' => $p->name]);
            }),
        ]);
    }

    public function fileManagement(Request $request): Response
    {
        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        abort_if(! $workspaceId, 403);

        return Inertia::render('tools/file-management', [
            'tabs' => $this->tabs($request, Tool::FileManagement),

            'overview' => Inertia::defer(function () use ($workspaceId) {
                $files = WorkspaceFile::query()->forWorkspace($workspaceId);

                return [
                    'total_files' => (clone $files)->count(),
                    'total_size' => (clone $files)->sum('size'),
                    'shared_count' => (clone $files)->where('is_shared', true)->count(),
                    'recent_files' => WorkspaceFile::query()
                        ->forWorkspace($workspaceId)
                        ->with('uploader:id,name')
                        ->latest()
                        ->limit(5)
                        ->get()
                        ->map(fn (WorkspaceFile $f) => [
                            'id' => $f->id,
                            'original_name' => $f->original_name,
                            'mime_type' => $f->mime_type,
                            'size' => $f->formattedSize(),
                            'is_shared' => $f->is_shared,
                            'uploader' => $f->uploader ? ['id' => $f->uploader->id, 'name' => $f->uploader->name] : null,
                            'created_at' => $f->created_at?->toDateTimeString(),
                        ]),
                ];
            }),

            'files_list' => Inertia::defer(function () use ($workspaceId) {
                return WorkspaceFile::query()
                    ->forWorkspace($workspaceId)
                    ->with(['uploader:id,name'])
                    ->latest()
                    ->get()
                    ->map(fn (WorkspaceFile $f) => [
                        'id' => $f->id,
                        'original_name' => $f->original_name,
                        'name' => $f->name,
                        'mime_type' => $f->mime_type,
                        'size' => $f->formattedSize(),
                        'size_bytes' => $f->size,
                        'is_shared' => $f->is_shared,
                        'uploader' => $f->uploader ? ['id' => $f->uploader->id, 'name' => $f->uploader->name] : null,
                        'created_at' => $f->created_at?->toDateTimeString(),
                    ]);
            }),

            'shared_list' => Inertia::defer(function () use ($workspaceId) {
                return WorkspaceFile::query()
                    ->forWorkspace($workspaceId)
                    ->where('is_shared', true)
                    ->with('uploader:id,name')
                    ->latest()
                    ->get()
                    ->map(fn (WorkspaceFile $f) => [
                        'id' => $f->id,
                        'original_name' => $f->original_name,
                        'mime_type' => $f->mime_type,
                        'size' => $f->formattedSize(),
                        'is_shared' => $f->is_shared,
                        'uploader' => $f->uploader ? ['id' => $f->uploader->id, 'name' => $f->uploader->name] : null,
                        'created_at' => $f->created_at?->toDateTimeString(),
                    ]);
            }),

            'recent_list' => Inertia::defer(function () use ($workspaceId) {
                return WorkspaceFile::query()
                    ->forWorkspace($workspaceId)
                    ->with('uploader:id,name')
                    ->latest()
                    ->limit(20)
                    ->get()
                    ->map(fn (WorkspaceFile $f) => [
                        'id' => $f->id,
                        'original_name' => $f->original_name,
                        'mime_type' => $f->mime_type,
                        'size' => $f->formattedSize(),
                        'is_shared' => $f->is_shared,
                        'uploader' => $f->uploader ? ['id' => $f->uploader->id, 'name' => $f->uploader->name] : null,
                        'created_at' => $f->created_at?->toDateTimeString(),
                    ]);
            }),
        ]);
    }

    public function expenses(Request $request): Response
    {
        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        return Inertia::render('tools/expenses', [
            'tabs' => $this->tabs($request, Tool::Expenses),

            'expense_statuses' => collect(ExpenseStatus::cases())->map(fn ($s) => [
                'value' => $s->value, 'label' => $s->label(), 'color' => $s->color(),
            ]),

            'overview' => Inertia::defer(function () use ($workspaceId) {
                $expenses = Expense::query()->forWorkspace($workspaceId);

                return [
                    'total_expenses' => (clone $expenses)->count(),
                    'total_amount' => (clone $expenses)->sum('amount'),
                    'pending_count' => (clone $expenses)->where('status', 'pending')->count(),
                    'approved_count' => (clone $expenses)->where('status', 'approved')->count(),
                    'billable_amount' => (clone $expenses)->where('is_billable', true)->sum('amount'),
                    'recent_expenses' => Expense::query()
                        ->forWorkspace($workspaceId)
                        ->with(['creator:id,name', 'category:id,name,color'])
                        ->orderByDesc('date')
                        ->limit(5)
                        ->get()
                        ->map(fn (Expense $e) => [
                            'id' => $e->id,
                            'title' => $e->title,
                            'amount' => $e->amount,
                            'currency' => $e->currency,
                            'status' => $e->status->value,
                            'date' => $e->date?->toDateString(),
                            'category' => $e->category ? ['id' => $e->category->id, 'name' => $e->category->name, 'color' => $e->category->color] : null,
                        ]),
                ];
            }),

            'expenses_list' => Inertia::defer(function () use ($workspaceId) {
                return Expense::query()
                    ->forWorkspace($workspaceId)
                    ->with(['creator:id,name', 'category:id,name,color'])
                    ->orderByDesc('date')
                    ->get()
                    ->map(fn (Expense $e) => [
                        'id' => $e->id,
                        'title' => $e->title,
                        'description' => $e->description,
                        'amount' => $e->amount,
                        'currency' => $e->currency,
                        'status' => $e->status->value,
                        'date' => $e->date?->toDateString(),
                        'receipt_url' => $e->receipt_url,
                        'is_billable' => $e->is_billable,
                        'category_id' => $e->category_id,
                        'category' => $e->category ? ['id' => $e->category->id, 'name' => $e->category->name, 'color' => $e->category->color] : null,
                        'creator' => ['id' => $e->creator?->id, 'name' => $e->creator?->name],
                    ]);
            }),

            'categories_list' => Inertia::defer(function () use ($workspaceId) {
                return ExpenseCategory::query()
                    ->forWorkspace($workspaceId)
                    ->withCount('expenses')
                    ->orderBy('name')
                    ->get()
                    ->map(fn (ExpenseCategory $c) => [
                        'id' => $c->id,
                        'name' => $c->name,
                        'color' => $c->color,
                        'expenses_count' => $c->expenses_count,
                    ]);
            }),

            'reports' => Inertia::defer(function () use ($workspaceId) {
                $byCategory = Expense::query()
                    ->forWorkspace($workspaceId)
                    ->with('category:id,name,color')
                    ->get()
                    ->groupBy('category_id')
                    ->map(function ($group) {
                        $first = $group->first();

                        return [
                            'category_id' => $first->category_id,
                            'category_name' => $first->category?->name ?? 'Uncategorised',
                            'category_color' => $first->category?->color ?? 'gray',
                            'total_amount' => $group->sum('amount'),
                            'count' => $group->count(),
                        ];
                    })
                    ->values();

                return [
                    'by_category' => $byCategory,
                ];
            }),
        ]);
    }

    public function proposals(Request $request): Response
    {
        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        return Inertia::render('tools/proposals', [
            'tabs' => $this->tabs($request, Tool::Proposals),

            'proposal_statuses' => collect(ProposalStatus::cases())->map(fn ($s) => [
                'value' => $s->value, 'label' => $s->label(), 'color' => $s->color(),
            ]),

            'contract_statuses' => collect(ContractStatus::cases())->map(fn ($s) => [
                'value' => $s->value, 'label' => $s->label(), 'color' => $s->color(),
            ]),

            'overview' => Inertia::defer(function () use ($workspaceId) {
                $proposals = Proposal::query()->forWorkspace($workspaceId);
                $contracts = Contract::query()->forWorkspace($workspaceId);

                return [
                    'total_proposals' => (clone $proposals)->count(),
                    'accepted_proposals' => (clone $proposals)->where('status', ProposalStatus::Accepted->value)->count(),
                    'pending_proposals' => (clone $proposals)->whereIn('status', [ProposalStatus::Sent->value, ProposalStatus::CounterProposed->value])->count(),
                    'total_contracts' => (clone $contracts)->count(),
                    'active_contracts' => (clone $contracts)->where('status', ContractStatus::Active->value)->count(),
                    'total_contract_value' => (clone $contracts)->whereIn('status', [ContractStatus::Active->value, ContractStatus::Signed->value])->sum('value'),
                    'recent_proposals' => Proposal::query()
                        ->forWorkspace($workspaceId)
                        ->with('creator:id,name')
                        ->orderByDesc('created_at')
                        ->limit(5)
                        ->get()
                        ->map(fn (Proposal $p) => [
                            'id' => $p->id,
                            'title' => $p->title,
                            'value' => $p->value,
                            'currency' => $p->currency,
                            'status' => $p->status->value,
                            'due_date' => $p->due_date?->toDateString(),
                        ]),
                ];
            }),

            'proposals_list' => Inertia::defer(function () use ($workspaceId) {
                return Proposal::query()
                    ->forWorkspace($workspaceId)
                    ->with('creator:id,name')
                    ->orderByDesc('created_at')
                    ->get()
                    ->map(fn (Proposal $p) => [
                        'id' => $p->id,
                        'title' => $p->title,
                        'description' => $p->description,
                        'value' => $p->value,
                        'currency' => $p->currency,
                        'status' => $p->status->value,
                        'due_date' => $p->due_date?->toDateString(),
                        'sent_at' => $p->sent_at?->toDateTimeString(),
                        'counter_title' => $p->counter_title,
                        'counter_description' => $p->counter_description,
                        'counter_value' => $p->counter_value,
                        'counter_at' => $p->counter_at?->toDateTimeString(),
                        'creator' => ['id' => $p->creator?->id, 'name' => $p->creator?->name],
                    ]);
            }),

            'contracts_list' => Inertia::defer(function () use ($workspaceId) {
                return Contract::query()
                    ->forWorkspace($workspaceId)
                    ->with(['creator:id,name', 'proposal:id,title'])
                    ->orderByDesc('created_at')
                    ->get()
                    ->map(fn (Contract $c) => [
                        'id' => $c->id,
                        'title' => $c->title,
                        'description' => $c->description,
                        'value' => $c->value,
                        'currency' => $c->currency,
                        'status' => $c->status->value,
                        'proposal_id' => $c->proposal_id,
                        'proposal' => $c->proposal ? ['id' => $c->proposal->id, 'title' => $c->proposal->title] : null,
                        'sent_at' => $c->sent_at?->toDateTimeString(),
                        'signed_at' => $c->signed_at?->toDateTimeString(),
                        'expires_at' => $c->expires_at?->toDateString(),
                        'creator' => ['id' => $c->creator?->id, 'name' => $c->creator?->name],
                    ]);
            }),

            'templates_list' => Inertia::defer(function () use ($workspaceId) {
                return ProposalTemplate::query()
                    ->forWorkspace($workspaceId)
                    ->with('creator:id,name')
                    ->orderBy('name')
                    ->get()
                    ->map(fn (ProposalTemplate $t) => [
                        'id' => $t->id,
                        'name' => $t->name,
                        'description' => $t->description,
                        'type' => $t->type,
                        'content' => $t->content,
                        'creator' => ['id' => $t->creator?->id, 'name' => $t->creator?->name],
                    ]);
            }),
        ]);
    }

    public function communication(Request $request): Response
    {
        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        return Inertia::render('tools/communication', [
            'tabs' => $this->tabs($request, Tool::Communication),

            'message_statuses' => collect(MessageStatus::cases())->map(fn ($s) => [
                'value' => $s->value, 'label' => $s->label(), 'color' => $s->color(),
            ]),

            'announcement_statuses' => collect(AnnouncementStatus::cases())->map(fn ($s) => [
                'value' => $s->value, 'label' => $s->label(), 'color' => $s->color(),
            ]),

            'overview' => Inertia::defer(function () use ($workspaceId) {
                $messages = Message::query()->forWorkspace($workspaceId);
                $announcements = Announcement::query()->forWorkspace($workspaceId);

                return [
                    'total_messages' => (clone $messages)->count(),
                    'sent_messages' => (clone $messages)->where('status', MessageStatus::Sent->value)->count(),
                    'pinned_messages' => (clone $messages)->where('is_pinned', true)->count(),
                    'total_announcements' => (clone $announcements)->count(),
                    'published_announcements' => (clone $announcements)->where('status', AnnouncementStatus::Published->value)->count(),
                    'recent_activity' => collect()
                        ->merge(
                            Message::query()->forWorkspace($workspaceId)
                                ->with('creator:id,name')
                                ->latest()
                                ->limit(10)
                                ->get()
                                ->map(fn (Message $m) => [
                                    'type' => 'message',
                                    'id' => $m->id,
                                    'title' => $m->subject,
                                    'status' => $m->status->value,
                                    'creator' => $m->creator?->name,
                                    'created_at' => $m->created_at?->toDateTimeString(),
                                ])
                        )
                        ->merge(
                            Announcement::query()->forWorkspace($workspaceId)
                                ->with('creator:id,name')
                                ->latest()
                                ->limit(10)
                                ->get()
                                ->map(fn (Announcement $a) => [
                                    'type' => 'announcement',
                                    'id' => $a->id,
                                    'title' => $a->title,
                                    'status' => $a->status->value,
                                    'creator' => $a->creator?->name,
                                    'created_at' => $a->created_at?->toDateTimeString(),
                                ])
                        )
                        ->sortByDesc('created_at')
                        ->values()
                        ->take(15),
                ];
            }),

            'messages_list' => Inertia::defer(function () use ($workspaceId) {
                return Message::query()
                    ->forWorkspace($workspaceId)
                    ->with('creator:id,name')
                    ->orderByDesc('is_pinned')
                    ->orderByDesc('created_at')
                    ->get()
                    ->map(fn (Message $m) => [
                        'id' => $m->id,
                        'subject' => $m->subject,
                        'body' => $m->body,
                        'status' => $m->status->value,
                        'is_pinned' => $m->is_pinned,
                        'sent_at' => $m->sent_at?->toDateTimeString(),
                        'creator' => ['id' => $m->creator?->id, 'name' => $m->creator?->name],
                    ]);
            }),

            'announcements_list' => Inertia::defer(function () use ($workspaceId) {
                return Announcement::query()
                    ->forWorkspace($workspaceId)
                    ->with('creator:id,name')
                    ->orderByDesc('created_at')
                    ->get()
                    ->map(fn (Announcement $a) => [
                        'id' => $a->id,
                        'title' => $a->title,
                        'content' => $a->content,
                        'status' => $a->status->value,
                        'published_at' => $a->published_at?->toDateTimeString(),
                        'creator' => ['id' => $a->creator?->id, 'name' => $a->creator?->name],
                    ]);
            }),
        ]);
    }

    /**
     * Resolve the configured tabs for a tool within the current workspace context.
     *
     * @return array<int, array{key: string, label: string}>
     */
    private function tabs(Request $request, Tool $tool): array
    {
        $workspaceId = $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        if (! $workspaceId) {
            return $tool->availableTabs();
        }

        $workspace = Workspace::find($workspaceId);

        if (! $workspace) {
            return $tool->availableTabs();
        }

        return $workspace->toolTabs($tool);
    }
}
