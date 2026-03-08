<?php

namespace App\Http\Controllers\Portal;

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
use App\Http\Controllers\Controller;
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
use App\Models\Workspace;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PortalToolController extends Controller
{
    public function projectManagement(Request $request): Response
    {
        /** @var Workspace $workspace */
        $workspace = $request->attributes->get('portal_workspace');

        abort_unless($workspace->hasTool(Tool::ProjectManagement), 403, 'Tool not available.');

        $toolRecord = $workspace->workspaceTools()->where('tool', Tool::ProjectManagement->value)->first();
        $readOnly = $toolRecord->portal_role->isReadOnly();
        $workspaceId = $workspace->id;

        return Inertia::render('tools/project-management', [
            'readOnly' => $readOnly,
            'tabs' => $workspace->toolTabs(Tool::ProjectManagement),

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
                $ws = Workspace::with('users:id,name,email')->find($workspaceId);

                return $ws?->users->map(fn ($u) => [
                    'id' => $u->id,
                    'name' => $u->name,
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
        /** @var Workspace $workspace */
        $workspace = $request->attributes->get('portal_workspace');

        abort_unless($workspace->hasTool(Tool::Meetings), 403, 'Tool not available.');

        $toolRecord = $workspace->workspaceTools()->where('tool', Tool::Meetings->value)->first();
        $readOnly = $toolRecord->portal_role->isReadOnly();
        $workspaceId = $workspace->id;

        return Inertia::render('tools/meetings', [
            'readOnly' => $readOnly,
            'tabs' => $workspace->toolTabs(Tool::Meetings),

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
                $ws = Workspace::with('users:id,name')->find($workspaceId);

                return $ws?->users->map(fn ($u) => [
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
        /** @var Workspace $workspace */
        $workspace = $request->attributes->get('portal_workspace');

        abort_unless($workspace->hasTool(Tool::Invoicing), 403, 'Tool not available.');

        $toolRecord = $workspace->workspaceTools()->where('tool', Tool::Invoicing->value)->first();
        $readOnly = $toolRecord->portal_role->isReadOnly();
        $workspaceId = $workspace->id;

        return Inertia::render('tools/invoicing', [
            'readOnly' => $readOnly,
            'tabs' => $workspace->toolTabs(Tool::Invoicing),

            'payment_methods' => collect(PaymentMethod::cases())->map(fn ($m) => [
                'value' => $m->value, 'label' => $m->label(),
            ]),

            'overview' => Inertia::defer(function () use ($workspaceId) {
                $invoices = Invoice::query()->forWorkspace($workspaceId);

                return [
                    'total_revenue' => (clone $invoices)->where('status', InvoiceStatus::Paid)->sum('total'),
                    'outstanding' => (clone $invoices)
                        ->whereIn('status', [InvoiceStatus::Sent, InvoiceStatus::Partial, InvoiceStatus::Overdue])
                        ->sum('amount_due'),
                    'overdue_count' => (clone $invoices)->where('status', InvoiceStatus::Overdue)->count(),
                    'draft_count' => (clone $invoices)->where('status', InvoiceStatus::Draft)->count(),
                    'recent_invoices' => Invoice::query()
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
                        ]),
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
        return $this->renderPlaceholder($request, Tool::TimeTracking, 'tools/time-tracking');
    }

    public function fileManagement(Request $request): Response
    {
        return $this->renderPlaceholder($request, Tool::FileManagement, 'tools/file-management');
    }

    public function expenses(Request $request): Response
    {
        /** @var Workspace $workspace */
        $workspace = $request->attributes->get('portal_workspace');

        abort_unless($workspace->hasTool(Tool::Expenses), 403, 'Tool not available.');

        $toolRecord = $workspace->workspaceTools()->where('tool', Tool::Expenses->value)->first();
        $readOnly = $toolRecord->portal_role->isReadOnly();
        $workspaceId = $workspace->id;

        return Inertia::render('tools/expenses', [
            'readOnly' => $readOnly,
            'tabs' => $workspace->toolTabs(Tool::Expenses),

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
        /** @var Workspace $workspace */
        $workspace = $request->attributes->get('portal_workspace');

        abort_unless($workspace->hasTool(Tool::Proposals), 403, 'Tool not available.');

        $toolRecord = $workspace->workspaceTools()->where('tool', Tool::Proposals->value)->first();
        $readOnly = $toolRecord->portal_role->isReadOnly();
        $workspaceId = $workspace->id;

        return Inertia::render('tools/proposals', [
            'readOnly' => $readOnly,
            'tabs' => $workspace->toolTabs(Tool::Proposals),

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
        /** @var Workspace $workspace */
        $workspace = $request->attributes->get('portal_workspace');

        abort_unless($workspace->hasTool(Tool::Communication), 403, 'Tool not available.');

        $toolRecord = $workspace->workspaceTools()->where('tool', Tool::Communication->value)->first();
        $readOnly = $toolRecord->portal_role->isReadOnly();
        $workspaceId = $workspace->id;

        return Inertia::render('tools/communication', [
            'readOnly' => $readOnly,
            'tabs' => $workspace->toolTabs(Tool::Communication),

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

    private function renderPlaceholder(Request $request, Tool $tool, string $component): Response
    {
        /** @var Workspace $workspace */
        $workspace = $request->attributes->get('portal_workspace');

        $toolRecord = $workspace->workspaceTools()->where('tool', $tool->value)->first();

        abort_unless($toolRecord !== null, 403, 'Tool not available.');

        return Inertia::render($component, [
            'readOnly' => $toolRecord->portal_role->isReadOnly(),
            'tabs' => $workspace->toolTabs($tool),
        ]);
    }
}
